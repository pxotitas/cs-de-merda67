import type { GameAudio } from './audio/audio';
import { ITEMS, itemIndex } from './kart/items';
import { RACE_PHASE, type RaceView } from './kart/raceView';
import type { RemoteView } from './net/interpolation';
import type { Member } from './net/protocol';
import { KART_PAINTS } from './render/kartModel';
import { colorOf } from './render/palette';
import type { Stage } from './render/stage';
import type { Session } from './session/session';
import { KART_HANDLING, KART_RULES } from './sim/driveConfig';
import type { PlayerState } from './sim/types';
import { find } from './ui/dom';
import { RaceHud } from './ui/raceHud';
import { TrackMap } from './ui/trackMap';

const paintOf = (id: number) => colorOf(KART_PAINTS[id % KART_PAINTS.length]);
/** Segundos de frente pro lado errado até avisar. */
const WRONG_AFTER = 1;
/** Escorregando de lado a esta velocidade, o pneu canta no volume todo. */
const SCREECH = { from: 2.5, full: 9 };
const BUMP_LOSS = 5;
const THUNDER = itemIndex('trovao');
const [BIG, SMALL] = KART_RULES.charges;

/** Transforma a corrida em tela, som e desenho. */
export class RacePresenter {
  private readonly hud: RaceHud;
  private map: TrackMap | null = null;
  private newestHit = 0;
  private last: RaceView | null = null;
  private backwards = 0;
  private was: Pick<PlayerState, 'boost' | 'drift' | 'grounded' | 'vy'> & { speed: number } = { boost: 0, drift: 0, grounded: true, vy: 0, speed: 0 };

  constructor(private readonly stage: Stage, private readonly audio: GameAudio, icons: readonly string[]) {
    this.hud = new RaceHud(icons, paintOf);
  }

  /** Trocou de sessão. */
  reset({ world }: Session): void {
    this.map = world.track ? new TrackMap(find<HTMLCanvasElement>('#race-map'), world.track) : null;
    this.last = null;
    this.newestHit = this.backwards = 0;
    this.hud.hide();
    this.audio.setSkid(0);
  }

  update({ race, members, selfId, player, world }: Session, views: readonly RemoteView[], dt: number): void {
    this.stage.race.update(race, this.stage.camera.position, dt, performance.now() / 1000);
    if (!race || !world.track) return;
    const speed = Math.hypot(player.vx, player.vz);
    const here = world.track.locate(player.x, player.y, player.z);
    const against = speed > 4 && (player.vx * here.dx + player.vz * here.dz) / speed < -0.3;
    this.backwards = against ? this.backwards + dt : 0;
    const held = Math.abs(player.drift);
    this.hud.update(race, members, selfId, {
      speed,
      boost: player.star > 0 ? 1 : player.boost / KART_RULES.padBoost,
      drift: held / BIG[0],
      level: held >= BIG[0] ? 2 : held >= SMALL[0] ? 1 : 0,
      wrongWay: this.backwards > WRONG_AFTER,
    });
    this.map!.draw(views.map(({ id, x, z }) => ({ x, z, color: paintOf(id), own: id === selfId })));
    this.listen(race, members, selfId);
    this.listenToKart(player, speed);
    this.last = race;
  }

  /** Pneu, turbo, pulo e batida do próprio kart. */
  private listenToKart(player: PlayerState, speed: number): void {
    const { was } = this;
    const { boost, drift, grounded, vy, heading, vx, vz } = player;
    const aside = Math.abs(vx * Math.cos(heading) - vz * Math.sin(heading));
    this.audio.setSkid(grounded ? Math.min(1, Math.max(0, (aside - SCREECH.from) / (SCREECH.full - SCREECH.from))) : 0);
    if (boost > was.boost) this.audio.play('kart_boost', { gain: 0.8 });
    for (const [ticks] of KART_RULES.charges) {
      if (Math.abs(drift) >= ticks && Math.abs(was.drift) < ticks) this.audio.play('kart_spark', { gain: 0.8, pitch: ticks === BIG[0] ? 1.3 : 1 });
    }
    if (was.grounded && !grounded && vy > KART_RULES.jumpSpeed / 2) this.audio.play('kart_hop', { gain: 0.9 });
    if (was.speed - speed > BUMP_LOSS && player.spin === 0) this.audio.play('kart_bump', { gain: Math.min(1, (was.speed - speed) / (KART_HANDLING.top / 2)) });
    this.was = { boost, drift, grounded, vy, speed };
  }

  /** Compara com a última visão pra saber o que acabou de acontecer. */
  private listen(race: RaceView, members: readonly Member[], selfId: number): void {
    const [phase, clock, laps, , racers, , hits] = race;
    const before = this.last;
    const own = racers.find(([id]) => id === selfId);
    const was = before?.[4].find(([id]) => id === selfId);
    if (before && phase === RACE_PHASE.grid && clock <= 30 && Math.ceil(clock / 10) !== Math.ceil(before[1] / 10)) this.audio.play('kart_beep', { gain: 0.8 });
    if (before && before[0] === RACE_PHASE.grid && phase === RACE_PHASE.racing) this.audio.play('kart_go', { gain: 0.9 });
    if (own && was) {
      const [, lap, place, item, rolling, finished] = own;
      if (item > 0 && was[3] === 0) for (const name of ['kart_box', 'kart_roll'] as const) this.audio.play(name, { gain: 0.8 });
      if (item > 0 && rolling === 0 && was[4] > 0) this.audio.play('kart_item', { gain: 0.8 });
      if (item === 0 && was[3] > 0) this.audio.play('kart_throw', { gain: 0.8 });
      if (lap > was[1]) this.audio.play(lap === laps ? 'kart_last_lap' : 'kart_lap', { gain: 0.8 });
      this.audio.hurryMusic(lap === laps && laps > 1 && finished === 0);
      if (finished > 0 && was[5] === 0) this.audio.play(place === 1 ? 'kart_won' : 'kart_done', { gain: 0.8 });
    }
    const nameOf = (id: number) => members.find((member) => member.id === id)?.name ?? 'alguém';
    for (const [serial, attacker, victim, kind] of hits) {
      if (serial <= this.newestHit) continue;
      this.newestHit = serial;
      const item = ITEMS[kind]?.name ?? 'alguma coisa';
      if (kind === THUNDER) this.audio.play('kart_zap', { gain: 0.6 });
      if (victim === selfId) {
        this.audio.play('kart_spin', { gain: 0.9 });
        this.hud.say(attacker === selfId ? `caiu no próprio ${item}` : `${nameOf(attacker)} te pegou: ${item}`, true);
      } else if (attacker === selfId) {
        this.audio.play('hitmark', { gain: 0.7 });
        this.hud.say(`pegou ${nameOf(victim)} com ${item}`);
      }
    }
  }
}
