import type { Collider, Uphill } from '../sim/types';
import type { Placement, Turn } from './types';

const DIRECTIONS: Uphill[] = ['north', 'west', 'south', 'east'];

function turnOnce(c: Collider): Collider {
  return {
    ...c,
    minX: c.minZ,
    maxX: c.maxZ,
    minZ: -c.maxX,
    maxZ: -c.minX,
    uphill: c.uphill && DIRECTIONS[(DIRECTIONS.indexOf(c.uphill) + 1) % 4],
  };
}

export function placeCollider(local: Collider, { at: [x, y, z], turn = 0 }: Placement): Collider {
  let c = local;
  for (let i = 0; i < turn; i++) c = turnOnce(c);
  return {
    ...c,
    minX: c.minX + x,
    maxX: c.maxX + x,
    minY: c.minY + y,
    maxY: c.maxY + y,
    minZ: c.minZ + z,
    maxZ: c.maxZ + z,
  };
}

/** Gira a peça 180° em volta do centro do mapa. */
export function opposite<P extends Placement>(piece: P): P {
  const [x, y, z] = piece.at;
  return { ...piece, at: [-x, y, -z], turn: (((piece.turn ?? 0) + 2) % 4) as Turn };
}
