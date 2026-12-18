import { collidersOf } from '../pieces';
import { traceWorld, type Ray } from '../sim/hitscan';
import type { Collider, World } from '../sim/types';
import { splitColliders } from '../sim/world';
import type { GameMap } from './types';

const LOW = -100;
const HIGH = 200;
const THICK = 5;
const SKY_REACH = 300;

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

export const barrelsOf = (map: GameMap) => map.pieces.filter((piece) => piece.kind === 'barrel');

/** Os barris ficam no fim de solid, na ordem de barrelsOf, pra BarrelField tirar os que quebraram. */
export function createWorld(map: GameMap): World {
  const ground: Collider[] = map.ground
    ? [{ minX: -200, maxX: 200, minY: -5, maxY: 0, minZ: -200, maxZ: 200 }]
    : [];
  const fixed = map.pieces.filter((piece) => piece.kind !== 'barrel');
  return splitColliders([...ground, ...barrier(map.halfSize), ...fixed.flatMap(collidersOf), ...barrelsOf(map).flatMap(collidersOf)]);
}

/** Tem alguma peça entre este raio e o céu? A barreira invisível não conta. */
export function sceneryBlocks(map: GameMap, ray: Ray): boolean {
  return traceWorld(splitColliders(map.pieces.flatMap(collidersOf)), ray, SKY_REACH) < SKY_REACH;
}
