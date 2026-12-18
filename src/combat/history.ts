import { heightOf } from '../sim/player';
import type { PlayerState } from '../sim/types';

const KEEP_TICKS = 60;

interface Pose {
  tick: number;
  x: number;
  y: number;
  z: number;
  height: number;
}

/** Posições recentes de um jogador, pro host conferir o tiro no instante que o atirador via. */
export class History {
  private readonly poses: Pose[] = [];

  record(tick: number, p: PlayerState): void {
    this.poses.push({ tick, x: p.x, y: p.y, z: p.z, height: heightOf(p) });
    if (this.poses.length > KEEP_TICKS) this.poses.shift();
  }

  clear(): void {
    this.poses.length = 0;
  }

  at(tick: number): Omit<Pose, 'tick'> | null {
    if (this.poses.length === 0) return null;
    const next = this.poses.findIndex((pose) => pose.tick >= tick);
    if (next === 0) return this.poses[0];
    const b = next === -1 ? this.poses[this.poses.length - 1] : this.poses[next];
    const a = next === -1 ? b : this.poses[next - 1];
    const t = b.tick > a.tick ? (tick - a.tick) / (b.tick - a.tick) : 0;
    const mix = (from: number, to: number) => from + (to - from) * t;
    return { x: mix(a.x, b.x), y: mix(a.y, b.y), z: mix(a.z, b.z), height: b.height };
  }
}
