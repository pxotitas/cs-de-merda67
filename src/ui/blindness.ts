import { Vector3, type PerspectiveCamera } from 'three';
import { traceWorld } from '../sim/hitscan';
import type { World } from '../sim/types';
import { find } from './dom';

const BLIND_TIME = 3.2;
/** De costas ainda incomoda um pouco. */
const BEHIND = 0.22;

/** Clarão da paparazzi e fumaça no rosto. */
export class Blindness {
  private readonly glare = find<HTMLElement>('#glare');
  private readonly haze = find<HTMLElement>('#haze');
  private left = 0;
  private shownGlare = 0;
  private shownHaze = 0;

  flash(camera: PerspectiveCamera, world: World, at: Vector3, radius: number): void {
    const way = at.clone().sub(camera.position);
    const distance = way.length();
    if (distance > radius) return;
    way.normalize();
    const { x, y, z } = camera.position;
    if (traceWorld(world, { x, y, z, dx: way.x, dy: way.y, dz: way.z }, distance) < distance - 0.3) return;
    const facing = camera.getWorldDirection(new Vector3()).dot(way) > 0.35 ? 1 : BEHIND;
    this.left = Math.max(this.left, facing * (1 - (distance / radius) * 0.6));
  }

  clear(): void {
    this.left = 0;
  }

  /** smoke: 0 a 1, quanto a câmera está dentro da fumaça. */
  update(dt: number, smoke: number): void {
    this.left = Math.max(0, this.left - dt / BLIND_TIME);
    const glare = Math.round(Math.min(1, this.left * 2) * 50) / 50;
    const haze = Math.round(smoke * 20) / 20;
    if (glare !== this.shownGlare) this.glare.style.opacity = String(glare);
    if (haze !== this.shownHaze) this.haze.style.opacity = String(haze * 0.94);
    this.shownGlare = glare;
    this.shownHaze = haze;
  }
}
