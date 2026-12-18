import type { Piece } from '../pieces';
import { opposite } from '../pieces/transform';
import type { Snack } from '../sim/snacks';
import type { Spawn } from './types';

/** Devolve a metade azul mais a vermelha, que é a mesma girada 180°. */
export function bothHalves(half: Piece[]): Piece[] {
  return [...half, ...half.map(toRed)];
}

function toRed(piece: Piece): Piece {
  const turned = opposite(piece);
  if ('cloth' in turned && turned.cloth === 'wool_blue') return { ...turned, cloth: 'wool_red' };
  if ('material' in turned && turned.material === 'wool_blue') return { ...turned, material: 'wool_red' } as Piece;
  return turned;
}

export function bothSnacks(half: readonly Snack[]): Snack[] {
  return half.flatMap(({ kind, at: [x, y, z] }): Snack[] => [{ kind, at: [x, y, z] }, { kind, at: [-x, y, -z] }]);
}

export function bothSpawns(blue: readonly (readonly [x: number, y: number, z: number])[]): Spawn[] {
  return blue.flatMap(([x, y, z]): Spawn[] => [
    { team: 'blue', x, y, z, yaw: 0 },
    { team: 'red', x: -x, y, z: -z, yaw: Math.PI },
  ]);
}
