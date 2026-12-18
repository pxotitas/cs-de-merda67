import type { PerspectiveCamera } from 'three';
import { PLAYER } from '../sim/config';
import { heightOf } from '../sim/player';
import type { PlayerState } from '../sim/types';

const BOB = 0.035;

/** Câmera em primeira pessoa: interpola entre ticks e suaviza degrau e agachada. */
export class PlayerCamera {
  private eye = PLAYER.height - PLAYER.eyeBelowTop;
  private smoothY: number | null = null;
  private stride = 0;

  reset(): void {
    this.smoothY = null;
  }

  update(
    camera: PerspectiveCamera,
    before: PlayerState,
    now: PlayerState,
    alpha: number,
    look: { yaw: number; pitch: number },
    dt: number,
  ): void {
    const mix = (a: number, b: number) => a + (b - a) * alpha;
    const ease = 1 - Math.exp(-18 * dt);
    const y = mix(before.y, now.y);
    this.smoothY ??= y;
    this.smoothY = now.grounded ? this.smoothY + (y - this.smoothY) * ease : y;
    this.eye += (heightOf(now) - PLAYER.eyeBelowTop - this.eye) * ease;

    const speed = now.grounded ? Math.hypot(now.vx, now.vz) : 0;
    this.stride += speed * dt * 1.9;
    const bob = Math.sin(this.stride) * BOB * Math.min(1, speed / 5);

    camera.position.set(mix(before.x, now.x), this.smoothY + this.eye + bob, mix(before.z, now.z));
    camera.rotation.set(look.pitch, look.yaw, 0);
  }
}
