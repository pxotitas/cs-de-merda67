import { collidersOf } from '../pieces';
import type { Collider } from '../sim/types';
import type { GameMap } from './types';

/** Todos os colliders do mapa, incluindo o chão. */
export function createWorld(map: GameMap): Collider[] {
  const ground: Collider = { minX: -60, maxX: 60, minY: -2, maxY: 0, minZ: -60, maxZ: 60 };
  return [ground, ...map.pieces.flatMap(collidersOf)];
}
