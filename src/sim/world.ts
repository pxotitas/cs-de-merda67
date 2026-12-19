import { MOVE } from './config';
import type { Collider, PlayerState, World } from './types';

function isSurf(c: Collider): boolean {
  if (!c.uphill) return false;
  const alongX = c.uphill === 'east' || c.uphill === 'west';
  const run = alongX ? c.maxX - c.minX : c.maxZ - c.minZ;
  return (c.maxY - c.minY) / run > MOVE.surfSlope;
}

export function splitColliders(colliders: readonly Collider[]): World {
  return {
    solid: colliders.filter((c) => !isSurf(c)),
    surf: colliders.filter(isSurf),
  };
}

const REACH = 1.2;
const REACH_Y = 3;

/** Só o que dá pra tocar neste tick, pra não testar o mapa inteiro toda vez. */
export function nearby(world: World, p: PlayerState): World {
  const close = (c: Collider) =>
    c.minX < p.x + REACH &&
    c.maxX > p.x - REACH &&
    c.minZ < p.z + REACH &&
    c.maxZ > p.z - REACH &&
    c.minY < p.y + REACH_Y &&
    c.maxY > p.y - REACH_Y;
  return { solid: [...world.solid, ...(world.parked ?? [])].filter(close), surf: world.surf.filter(close) };
}
