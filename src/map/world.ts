import { collidersOf } from '../pieces';
import type { Collider, World } from '../sim/types';
import { splitColliders } from '../sim/world';
import type { GameMap } from './types';

const LOW = -100;
const HIGH = 200;
const THICK = 5;

/** Paredes invisíveis em volta da área jogável, altas demais pra pular. */
function barrier([x, z]: GameMap['halfSize']): Collider[] {
  const wide = x + THICK;
  const deep = z + THICK;
  const base = { minX: -wide, maxX: wide, minY: LOW, maxY: HIGH, minZ: -deep, maxZ: deep };
  return [
    { ...base, minX: x },
    { ...base, maxX: -x },
    { ...base, minZ: z },
    { ...base, maxZ: -z },
  ];
}

export function createWorld(map: GameMap): World {
  const ground: Collider[] = map.ground
    ? [{ minX: -200, maxX: 200, minY: -5, maxY: 0, minZ: -200, maxZ: 200 }]
    : [];
  return splitColliders([...ground, ...barrier(map.halfSize), ...map.pieces.flatMap(collidersOf)]);
}
