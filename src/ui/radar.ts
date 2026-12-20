import type { PlayerState, World } from '../sim/types';
import { find } from './dom';

const SCALE = 4;
const RANGE = 18;
const WALL = 1.2;

export interface Mark {
  x: number;
  z: number;
  kind: 'ally' | 'site' | 'bomb' | 'flag blue' | 'flag red';
  letter?: string;
}

/** Radar redondo. O mapa é desenhado uma vez; girar e mover fica por conta do navegador. */
export class Radar {
  private readonly element = find<HTMLElement>('#radar');
  private readonly plan = find<HTMLCanvasElement>('#radar canvas');
  private readonly dots: HTMLElement[] = [];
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
      plan.fillStyle = floor ? '#4a433b' : height >= WALL ? '#d8ccb8' : '#8a7d6c';
      plan.fillRect((c.minX + halfX) * SCALE, (c.minZ + halfZ) * SCALE, (c.maxX - c.minX) * SCALE, (c.maxZ - c.minZ) * SCALE);
    }
  }

  update(player: PlayerState, yaw: number, marks: readonly Mark[]): void {
    const middle = this.element.clientWidth / 2;
    const zoom = middle / (RANGE * SCALE);
    const x = (this.half[0] + player.x) * SCALE;
    const z = (this.half[1] + player.z) * SCALE;
    this.plan.style.transform = `translate(${middle}px, ${middle}px) rotate(${yaw}rad) scale(${zoom}) translate(${-x}px, ${-z}px)`;

    while (this.dots.length < marks.length) {
      const dot = document.createElement('i');
      this.element.append(dot);
      this.dots.push(dot);
    }
    this.dots.forEach((dot, i) => {
      const mark = marks[i];
      dot.hidden = !mark;
      if (!mark) return;
      dot.className = mark.kind;
      if (dot.textContent !== (mark.letter ?? '')) dot.textContent = mark.letter ?? '';
      const dx = (mark.x - player.x) * SCALE * zoom;
      const dz = (mark.z - player.z) * SCALE * zoom;
      // O que está fora do alcance fica na borda, mostrando a direção.
      const squeeze = Math.min(1, (middle - 7) / Math.max(1, Math.hypot(dx, dz)));
      const px = (dx * Math.cos(yaw) - dz * Math.sin(yaw)) * squeeze;
      const pz = (dx * Math.sin(yaw) + dz * Math.cos(yaw)) * squeeze;
      dot.style.transform = `translate(${middle + px}px, ${middle + pz}px)`;
    });
  }
}
