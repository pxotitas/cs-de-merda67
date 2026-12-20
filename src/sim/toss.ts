import { findFloor } from './collision';
import type { Collider } from './types';

/** Arremesso de mesa, caixa e barril. Metros e segundos. */
const TOSS = { gravity: 15, lift: 4.1, liftPerForce: 0.3, push: 0.75, fastest: 9, slack: 0.12, deepest: -30 };

export interface Toss {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
}

/** way é o rumo e force a velocidade de quem bateu. Host e convidados fazem a mesma conta. */
export function tossFrom({ x, y, z }: Pick<Toss, 'x' | 'y' | 'z'>, way: number, force: number): Toss {
  const speed = Math.min(TOSS.fastest, force) * TOSS.push;
  return { x, y, z, vx: Math.sin(way) * speed, vy: TOSS.lift + Math.min(TOSS.fastest, force) * TOSS.liftPerForce, vz: Math.cos(way) * speed };
}

export function tossAt({ x, y, z, vx, vy, vz }: Toss, seconds: number): { x: number; y: number; z: number } {
  return { x: x + vx * seconds, y: y + vy * seconds - (TOSS.gravity * seconds * seconds) / 2, z: z + vz * seconds };
}

/** Quanto tempo a peça passa no ar, indo do chão de onde saiu até o mesmo nível. */
export const airTime = ({ vy }: Toss): number => (vy * 2) / TOSS.gravity;

const inside = (box: Collider, x: number, y: number, z: number) => x > box.minX && x < box.maxX && z > box.minZ && z < box.maxZ && y > box.minY && y < box.maxY;

/** Entre um instante e outro, bateu em alguma coisa? height: altura da peça, pra usar o meio dela. */
export function tossLands(solid: readonly Collider[], toss: Toss, seconds: number, step: number, height: number): boolean {
  const before = tossAt(toss, Math.max(0, seconds - step));
  const now = tossAt(toss, seconds);
  if (now.y < TOSS.deepest) return true;
  // Parede no caminho estoura ali mesmo, no meio da peça.
  if (solid.some((box) => inside(box, now.x, now.y + height / 2, now.z))) return true;
  if (now.y >= before.y) return false;
  const floor = findFloor(solid, now.x, now.z, before.y + TOSS.slack, TOSS.deepest);
  return floor !== null && now.y <= floor;
}
