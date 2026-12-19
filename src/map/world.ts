import { collidersOf } from '../pieces';
import { traceWorld, type Ray } from '../sim/hitscan';
import type { Collider, World } from '../sim/types';
import { setCars } from '../sim/cars';
import { Track } from '../sim/track';
import { splitColliders } from '../sim/world';
import { breakablesOf, isFixed } from './breaks';
import { carsOf } from './parking';
import { sitSpotsOf } from './sitting';
import { shellsOf } from './skin';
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

/** O que quebra fica no fim de solid, na ordem de breakablesOf, pra BreakableField tirar os que quebraram. */
export function createWorld(map: GameMap): World {
  if (map.track) return { solid: [], surf: [], track: new Track(map.track) };
  const ground: Collider[] = map.ground
    ? [{ minX: -200, maxX: 200, minY: -5, maxY: 0, minZ: -200, maxZ: 200 }]
    : [];
  const fixed = map.pieces.filter(isFixed);
  const edge = [...ground, ...barrier(map.halfSize)];
  const { fixed: scenery, breakables } = shellsOf(map);
  const fragile = breakablesOf(map).flatMap(collidersOf).map((box) => ({ ...box, fragile: true }));
  const world: World = {
    ...splitColliders([...edge, ...fixed.flatMap(collidersOf), ...fragile]),
    spots: sitSpotsOf(map),
    looks: { edge, shells: [scenery, ...breakables] },
  };
  setCars(world, carsOf(map));
  return world;
}

/** Tem alguma peça entre este raio e o céu? A barreira invisível não conta. */
export function sceneryBlocks(map: GameMap, ray: Ray): boolean {
  const { fixed, breakables } = shellsOf(map);
  return traceWorld({ solid: [], surf: [], looks: { edge: [], shells: [fixed, ...breakables] } }, ray, SKY_REACH) < SKY_REACH;
}
