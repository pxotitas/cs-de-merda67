import { PLAYER } from './config';
import type { Collider } from './types';

const EPS = 1e-4;
export const HALF = PLAYER.halfWidth;

export interface Body {
  x: number;
  y: number;
  z: number;
}

export function overlapsXZ(c: Collider, x: number, z: number): boolean {
  return (
    x + HALF > c.minX + EPS &&
    x - HALF < c.maxX - EPS &&
    z + HALF > c.minZ + EPS &&
    z - HALF < c.maxZ - EPS
  );
}

/** Altura do topo do collider debaixo do corpo (ponto mais alto tocado pela base). */
export function topAt(c: Collider, x: number, z: number): number {
  if (!c.uphill) return c.maxY;
  let t: number;
  switch (c.uphill) {
    case 'east':
      t = (x + HALF - c.minX) / (c.maxX - c.minX);
      break;
    case 'west':
      t = (c.maxX - (x - HALF)) / (c.maxX - c.minX);
      break;
    case 'south':
      t = (z + HALF - c.minZ) / (c.maxZ - c.minZ);
      break;
    case 'north':
      t = (c.maxZ - (z - HALF)) / (c.maxZ - c.minZ);
      break;
  }
  return c.minY + (c.maxY - c.minY) * Math.min(1, Math.max(0, t));
}

export function hits(c: Collider, x: number, y: number, z: number, height: number): boolean {
  return overlapsXZ(c, x, z) && y < topAt(c, x, z) - EPS && y + height > c.minY + EPS;
}

export function isFree(
  world: readonly Collider[],
  x: number,
  y: number,
  z: number,
  height: number,
): boolean {
  return !world.some((c) => hits(c, x, y, z, height));
}

/** Anda num eixo, subindo degraus baixos. Retorna false se bateu em algo. */
export function moveHorizontal(
  world: readonly Collider[],
  body: Body,
  axis: 'x' | 'z',
  delta: number,
  height: number,
  grounded: boolean,
): boolean {
  if (delta === 0) return true;
  const nx = axis === 'x' ? body.x + delta : body.x;
  const nz = axis === 'z' ? body.z + delta : body.z;
  const touching = world.filter((c) => hits(c, nx, body.y, nz, height));

  if (touching.length === 0) {
    body.x = nx;
    body.z = nz;
    return true;
  }

  const top = Math.max(...touching.map((c) => topAt(c, nx, nz)));
  const slope = touching.every((c) => c.uphill);
  const reach = grounded || slope ? PLAYER.stepHeight : PLAYER.airStepHeight;
  if (top - body.y <= reach && isFree(world, nx, top, nz, height)) {
    body.x = nx;
    body.y = top;
    body.z = nz;
    return true;
  }

  const from = body[axis];
  let to = from + delta;
  for (const c of touching) {
    const face =
      delta > 0
        ? (axis === 'x' ? c.minX : c.minZ) - HALF
        : (axis === 'x' ? c.maxX : c.maxZ) + HALF;
    const wasOutside = delta > 0 ? from <= face + EPS : from >= face - EPS;
    const limit = wasOutside ? face : from;
    to = delta > 0 ? Math.min(to, limit) : Math.max(to, limit);
  }
  body[axis] = to;
  return false;
}

/** Chão mais alto entre `from` e `to` (to < from), ou null. */
export function findFloor(
  world: readonly Collider[],
  x: number,
  z: number,
  from: number,
  to: number,
): number | null {
  let floor: number | null = null;
  for (const c of world) {
    if (!overlapsXZ(c, x, z)) continue;
    const top = topAt(c, x, z);
    if (top <= from + EPS && top >= to && (floor === null || top > floor)) floor = top;
  }
  return floor;
}

/** Teto mais baixo entre `from` e `to` (to > from), ou null. */
export function findCeiling(
  world: readonly Collider[],
  x: number,
  z: number,
  from: number,
  to: number,
): number | null {
  let ceiling: number | null = null;
  for (const c of world) {
    if (!overlapsXZ(c, x, z)) continue;
    if (c.minY >= from - EPS && c.minY < to && (ceiling === null || c.minY < ceiling)) {
      ceiling = c.minY;
    }
  }
  return ceiling;
}
