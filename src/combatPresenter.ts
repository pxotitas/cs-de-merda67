import { Vector3 } from 'three';
import { ShuffleBag } from './audio/shuffleBag';
import type { GameAudio, SoundName } from './audio/audio';
import type { Point } from './audio/sounds';
import type { BlastEvent, CombatHooks, HitEvent, HurtEvent, KillEvent, ShotEvent } from './combat/events';
import { stuffAt, type Stuff } from './map/breaks';
import type { GameMap } from './map/types';
import type { RemoteView } from './net/interpolation';
import type { Member } from './net/protocol';
import type { Stage } from './render/stage';
import { LANDS_AT, styleFor } from './render/deathPose';
import { currentWeapon, type CombatState } from './sim/combat';
import { MELEE, WEAPONS, type BlastEffect, type ShotSound } from './sim/weapons';
import type { CombatFeedback } from './ui/combatFeedback';

/** Volume de perto, e a distância em que cai pela metade. */
const LOUDNESS: Record<ShotSound, [gain: number, reach: number]> = {
  pistol: [0.6, 11],
  silenced: [0.45, 2.5],
  heavy: [0.8, 14],
  smg: [0.5, 11],
  rifle: [0.65, 15],
  carbine: [0.62, 15],
  shotgun: [0.85, 14],
  sniper: [0.9, 22],
  knife: [0.5, 2],
  rocket: [0.8, 14],
  launcher: [0.8, 10],
  bow: [0.7, 5],
  throw: [0.5, 3],
  plasma: [0.6, 11],
};
/** Som, volume e distância de cada tipo de explosão. */
const BLAST_SOUNDS: Record<BlastEffect, [sound: SoundName, gain: number, reach: number]> = {
  blast: ['explosion', 1, 16],
  flash: ['flashbang', 0.9, 14],
  smoke: ['smoke', 0.7, 6],
  spring: ['spring', 0.9, 9],
  arrow: ['impact', 0.8, 4],
  plasma: ['plasma_hit', 0.7, 6],
  crumble: ['break_wood', 1, 8],
  splash: ['eat', 1, 8],
};
const BREAK_SOUNDS: Record<Stuff, SoundName> = {
  madeira: 'break_wood',
  vidro: 'break_glass',
  barro: 'break_clay',
  plástico: 'break_plastic',
  neve: 'break_snow',
  abóbora: 'break_snow',
  metal: 'clang',
  concreto: 'break_clay',
};
const SHAKE_RANGE = 14;
/** Dos pés até a câmera de quem está jogando. */
const EYE = 1.62;
const KILL_SOUNDS = ['kill_1', 'kill_2', 'kill_3', 'kill_4', 'kill_5', 'kill_6', 'kill_7', 'kill_8', 'kill_9'] as const;
const RELOAD_SOUND_LENGTH = 0.75;

export interface PresenterView {
  map: GameMap;
  selfId: number;
  members: readonly Member[];
  others: readonly RemoteView[];
}

/** Transforma o que aconteceu na partida em som, clarão, marca na parede e aviso na tela. */
export class CombatPresenter implements CombatHooks {
  /** Quem está caindo, e quando bate no chão. */
  private falling: { id: number; at: Point; when: number }[] = [];
  private slot = 0;
  private reloading = false;
  private clicked = false;
  /** Tocam da segunda morte seguida em diante, sem repetir na mesma sequência. */
  private readonly killSounds = new ShuffleBag(KILL_SOUNDS);
  private meals = 0;

  constructor(
    private readonly stage: Stage,
    private readonly audio: GameAudio,
    private readonly feedback: CombatFeedback,
    private readonly view: () => PresenterView,
    private readonly onShake: (strength: number) => void,
    private readonly onFlash: (at: Vector3, radius: number) => void,
  ) {}

  onShot({ shooter, weapon, ends }: ShotEvent): void {
    const own = shooter === this.view().selfId;
    const { slot, sound, pitch } = WEAPONS[weapon];
    const [gain, reach] = LOUDNESS[sound];
    const side = own ? this.stage.viewModel.fire(weapon) : 1;
    const from = this.stage.avatars.fire(shooter) ?? (own ? this.ownMuzzle(side) : null);
    if (!from) return;
    this.audio.play(sound, { gain, pitch: pitch * (0.97 + Math.random() * 0.06), reach, at: own ? undefined : from });
    this.stage.effects.shot(from, ends, slot === MELEE);
    const wall = ends.find((end) => end.surface === 'wall');
    if (wall) this.audio.play('impact', { gain: 0.5, at: wall, reach: 2.5 });
  }

  onBlast({ weapon, x, y, z }: BlastEvent): void {
    const { effect, radius } = WEAPONS[weapon].projectile!;
    const at = new Vector3(x, y, z);
    const [sound, gain, reach] = BLAST_SOUNDS[effect];
    const stuff = effect === 'crumble' ? stuffAt(this.view().map, at) : undefined;
    this.audio.play(stuff ? BREAK_SOUNDS[stuff] : sound, { gain, reach, at, pitch: 0.92 + Math.random() * 0.16 });
    this.stage.blasts.burst(effect, at, radius, stuff);
    const distance = this.stage.camera.position.distanceTo(at);
    if (effect === 'blast') this.onShake(Math.max(0, 1 - distance / SHAKE_RANGE));
    if (effect === 'flash') this.onFlash(at, radius);
  }

  /** Um pouco à frente, à direita e abaixo dos olhos. */
  private ownMuzzle(side = 1): Vector3 {
    return new Vector3(0.12 * side, -0.11, -0.7).applyMatrix4(this.stage.camera.matrixWorld);
  }

  onHit({ head }: HitEvent): void {
    this.feedback.hit(head ? 'head' : 'body');
    this.audio.play(head ? 'headshot' : 'hitmark', { gain: head ? 0.6 : 0.4 });
  }

  onHurt({ attacker, damage }: HurtEvent): void {
    const { camera } = this.stage;
    const from = this.view().others.find((other) => other.id === attacker);
    const angle = from
      ? -(Math.atan2(camera.position.x - from.x, camera.position.z - from.z) - camera.rotation.y)
      : null;
    this.feedback.hurt(damage, angle);
    this.audio.play('hit', { gain: 0.6 });
  }

  onKill(kill: KillEvent): void {
    const { members, selfId, others } = this.view();
    this.feedback.kill(kill, members, selfId);
    if (kill.killer === selfId && kill.victim !== selfId) {
      this.feedback.hit('kill');
      const life = this.feedback.countKill(kill.head);
      if (life === 1) this.killSounds.restart();
      else this.audio.play(this.killSounds.next(), { gain: 0.7 });
    }
    const at = others.find((other) => other.id === kill.victim);
    if (at || kill.victim === selfId) this.audio.play('death', { gain: 0.6, at, reach: 5 });
    this.drop(kill, at ?? this.stage.camera.position);
  }

  update(combat: CombatState, yaw: number, waiting: boolean, watching: boolean): void {
    this.audio.listen(this.stage.camera.position, yaw);
    this.feedback.update(combat.health <= 0, waiting, watching);
    this.ownWeaponSounds(combat);
    this.land();
  }

  /** O corpo cai pro lado em que o tiro ia, e a alma sobe. */
  private drop({ killer, victim, weapon, head }: KillEvent, body: Point): void {
    const { others, selfId } = this.view();
    const from = killer === selfId ? this.stage.camera.position : (others.find((other) => other.id === killer) ?? body);
    const away = killer === victim ? Math.random() * Math.PI * 2 : Math.atan2(-(body.x - from.x), -(body.z - from.z));
    const style = styleFor(weapon, head, Math.random());
    this.stage.avatars.die(victim, { style, way: away });
    const at = { x: body.x, y: victim === selfId ? body.y - EYE : body.y, z: body.z };
    this.stage.ghosts.raise(at);
    this.stage.blasts.burst('crumble', new Vector3(at.x, at.y + 1, at.z), 1, 'neve');
    this.falling.push({ id: victim, at, when: performance.now() + LANDS_AT[style] * 1000 });
  }

  private land(): void {
    const now = performance.now();
    for (const { at } of this.falling.filter(({ when }) => when <= now)) {
      this.audio.play('body_fall', { gain: 0.8, at, reach: 5 });
      this.stage.blasts.burst('arrow', new Vector3(at.x, at.y + 0.15, at.z), 1);
    }
    this.falling = this.falling.filter(({ when }) => when > now);
  }

  private ownWeaponSounds(combat: CombatState): void {
    const weapon = currentWeapon(combat);
    if (combat.slot !== this.slot) this.audio.play('weapon_change', { gain: 0.45 });
    this.slot = combat.slot;
    const reloading = combat.reload > 0;
    if (reloading && !this.reloading) this.audio.play('reload', { gain: 0.5, pitch: (RELOAD_SOUND_LENGTH / weapon.reload) ** 0.5 });
    this.reloading = reloading;
    const eaten = weapon.heal > 0 && combat.slot === this.slot && combat.ammo[combat.slot] < this.meals;
    if (eaten) this.audio.play('eat', { gain: 0.8 });
    this.meals = weapon.heal > 0 ? combat.ammo[combat.slot] : 0;
    const clicking = combat.fireHeld && weapon.slot !== MELEE && combat.ammo[combat.slot] === 0 && combat.reserve[combat.slot] === 0;
    if (clicking && !this.clicked) this.audio.play('empty', { gain: 0.5 });
    this.clicked = clicking;
  }
}
