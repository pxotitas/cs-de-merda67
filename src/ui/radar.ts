import type { PlayerState, World } from '../sim/types';
import { find } from './dom';

const SCALE = 4;
const RANGE = 18;
const WALL = 1.2;

/** Radar redondo, que gira com o jogador. O mapa é desenhado uma vez só. */
export class Radar {
  private readonly canvas = find<HTMLCanvasElement>('#radar');
  private readonly context = this.canvas.getContext('2d')!;
  private plan = document.createElement('canvas');

  setWorld(world: World, [halfX, halfZ]: readonly [number, number]): void {
    this.plan = document.createElement('canvas');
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

  draw(player: PlayerState, yaw: number): void {
    const { context, canvas, plan } = this;
    const middle = canvas.width / 2;
    const zoom = middle / (RANGE * SCALE);
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.translate(middle, middle);
    context.rotate(yaw);
    context.scale(zoom, zoom);
    context.globalAlpha = 0.85;
    context.drawImage(plan, -plan.width / 2 - player.x * SCALE, -plan.height / 2 - player.z * SCALE);
    context.globalAlpha = 1;
    context.setTransform(1, 0, 0, 1, middle, middle);
    context.fillStyle = '#ffd24a';
    context.beginPath();
    context.moveTo(0, -8);
    context.lineTo(6, 6);
    context.lineTo(-6, 6);
    context.fill();
  }
}
