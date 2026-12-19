import type { GameAudio, SoundName } from './audio/audio';
import { surfaceAt } from './map/surface';
import type { GameMap } from './map/types';
import type { RemoteView } from './net/interpolation';
import { MOVE } from './sim/config';
import { isRiding } from './sim/drive';

/** Metros entre um passo e outro. */
const STRIDE = 2;
/** Abaixo disto ninguém ouve: é o andar devagar. */
const QUIET = MOVE.walkSpeed + 0.4;
/** Volume de perto e distância em que cai pela metade. Inimigo se ouve mais que amigo. */
const HEARD = { enemy: { gain: 1.15, reach: 5.5 }, friend: { gain: 0.5, reach: 3 } };
const OWN_GAIN = 0.3;
const RUNNING = { from: MOVE.runSpeed * 1.1, louder: 1.3 };
/** Queda menor que isto, em metros, não faz barulho. */
const DROP = 0.45;
const VARIANTS = 2;

interface Walker {
  x: number;
  y: number;
  z: number;
  distance: number;
  grounded: boolean;
  /** O ponto mais alto desde que saiu do chão. */
  peak: number;
  weapon: number;
  reloading: boolean;
  foot: number;
}

/** Tudo que o corpo dos outros faz de barulho, e os seus passos: passo pelo piso, pulo, queda, recarga e troca de arma. */
export class Footsteps {
  private readonly walkers = new Map<number, Walker>();

  constructor(private readonly audio: GameAudio) {}

  update(map: GameMap, own: RemoteView, others: readonly RemoteView[], isEnemy: (id: number) => boolean): void {
    for (const id of this.walkers.keys()) if (id !== own.id && !others.some((other) => other.id === id)) this.walkers.delete(id);
    this.walk(map, own, null);
    for (const other of others) this.walk(map, other, isEnemy(other.id) ? HEARD.enemy : HEARD.friend);
  }

  /** heard null é quem está jogando aqui: toca no meio dos ouvidos, e pulo e queda já tocam na hora do tick. */
  private walk(map: GameMap, body: RemoteView, heard: { gain: number; reach: number } | null): void {
    const { id, x, y, z, grounded, weapon, reloading } = body;
    const last = this.walkers.get(id);
    const walker: Walker = { x, y, z, distance: 0, grounded, peak: y, weapon, reloading, foot: last?.foot ?? 0 };
    this.walkers.set(id, walker);
    if (!last || body.dead || isRiding(body) || Math.hypot(x - last.x, z - last.z) > STRIDE) return;

    const play = (sound: SoundName, gain: number, reach = 1) =>
      this.audio.play(sound, heard ? { gain: heard.gain * gain, reach: heard.reach * reach, at: { x, y: y + 0.2, z }, pitch: 0.94 + Math.random() * 0.12, sharp: true } : { gain: OWN_GAIN * gain, pitch: 0.94 + Math.random() * 0.12 });
    const step = (gain: number) => play(`step_${surfaceAt(map, body)}_${(walker.foot = (walker.foot % VARIANTS) + 1) as 1 | 2}`, gain);

    walker.peak = grounded ? y : Math.max(last.peak, y);
    if (heard) {
      if (last.grounded && !grounded && y > last.y) play('jump', 1);
      if (!last.grounded && grounded && last.peak - y > DROP) {
        play('land', Math.min(1.6, 0.8 + (last.peak - y) * 0.25), 1.3);
        step(1.2);
      }
      if (reloading && !last.reloading) play('reload', 0.8, 0.8);
      if (weapon !== last.weapon) play('weapon_change', 0.6, 0.5);
    }
    if (!grounded || body.crouched || body.speed <= QUIET) return;
    walker.distance = last.distance + Math.hypot(x - last.x, z - last.z);
    if (walker.distance < STRIDE) return;
    walker.distance = 0;
    step(body.speed > RUNNING.from ? RUNNING.louder : 1);
  }
}
