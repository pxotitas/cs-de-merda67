import type { PlayerState, World } from '../sim/types';
import { find } from './dom';

const SCALE = 4;
const RANGE = 18;
const WALL = 1.2;

/** Radar redondo. O mapa é desenhado uma vez; girar e mover fica por conta do navegador. */
export class Radar {
  private readonly element = find<HTMLElement>('#radar');
  private readonly plan = find<HTMLCanvasElement>('#radar canvas');
  private half: readonly [number, number] = [0, 0];

  setWorld(world: World, half: readonly [number, number]): void {
    const [halfX, halfZ] = half;
    this.half = half;
    this.plan.width = halfX * 2 * SCALE;
    this.plan.height = halfZ * 2 * SCALE;
    const plan = this.plan.getContext('2d')!;
    const inside = [...world.solid, ...world.surf].filter(
      (c) => c.maxX <= halfX + 4 && c.minX >= -halfX - 4 && c.maxZ <= halfZ + 4 && c.minZ >= -halfZ - 4,
    );
    for (const c of inside) {
      const height = c.maxY - c.minY;
      if (c.minY > 2 && height < WALL) continue;
      const floor = c.minY < 0 || c.uphill;
      plan.fillStyle = floor ? '#4f8f48' : height >= WALL ? '#9af08a' : '#5fae55';
      plan.fillRect((c.minX + halfX) * SCALE, (c.minZ + halfZ) * SCALE, (c.maxX - c.minX) * SCALE, (c.maxZ - c.minZ) * SCALE);
    }
  }

  update(player: PlayerState, yaw: number): void {
    const middle = this.element.clientWidth / 2;
    const zoom = middle / (RANGE * SCALE);
    const x = (this.half[0] + player.x) * SCALE;
    const z = (this.half[1] + player.z) * SCALE;
    this.plan.style.transform = `translate(${middle}px, ${middle}px) rotate(${yaw}rad) scale(${zoom}) translate(${-x}px, ${-z}px)`;
  }
}
