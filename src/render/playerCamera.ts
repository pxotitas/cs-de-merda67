import type { PerspectiveCamera } from 'three';
import { PLAYER, RUN_SPEED } from '../sim/config';
import { heightOf } from '../sim/player';
import type { PlayerState } from '../sim/types';

const BOB = 0.03;
const MAX_LAG = 0.8;
/** Altura dos olhos de quem morreu, e quanto a cabeça tomba. */
const DEAD_EYE = 0.35;
const DEAD_ROLL = 0.5;

/** Câmera em primeira pessoa: interpola entre ticks e suaviza degrau e agachada. */
export class PlayerCamera {
  private lag = 0;
  private last: number | null = null;
  private stride = 0;
  private dip = 0;
  private fall = 0;

  reset(): void {
    this.last = null;
    this.lag = 0;
    this.fall = 0;
  }

  update(
    camera: PerspectiveCamera,
    before: PlayerState,
    now: PlayerState,
    alpha: number,
    correction: { x: number; y: number; z: number },
    look: { yaw: number; pitch: number },
    dead: boolean,
    dt: number,
  ): void {
    const mix = (a: number, b: number) => a + (b - a) * alpha;
    const eye = mix(before.y + heightOf(before), now.y + heightOf(now)) - PLAYER.eyeBelowTop;

    // No chão, mudança brusca de altura (degrau, agachar) vira atraso que some aos poucos.
    if (this.last !== null && now.grounded && before.grounded) this.lag += this.last - eye;
    this.lag = Math.max(-MAX_LAG, Math.min(MAX_LAG, this.lag)) * Math.exp(-16 * dt);
    this.last = eye;

    if (now.grounded && !before.grounded) this.dip = Math.min(0.12, -before.vy * 0.012);
    this.dip *= Math.exp(-11 * dt);

    const speed = now.grounded ? Math.hypot(now.vx, now.vz) : 0;
    this.stride += speed * dt * 1.9;
    const bob = Math.sin(this.stride) * BOB * Math.min(1, speed / RUN_SPEED);

    this.fall = dead ? Math.min(1, this.fall + dt * 2.6) : 0;
    const drop = (eye - now.y - DEAD_EYE) * this.fall;
    camera.position.set(mix(before.x, now.x) + correction.x, eye + this.lag + correction.y + bob - this.dip - drop, mix(before.z, now.z) + correction.z);
    camera.rotation.set(look.pitch, look.yaw, this.fall * DEAD_ROLL);
  }
}
