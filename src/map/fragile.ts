import { collidersOf, type Piece } from '../pieces';
import { box } from '../pieces/geometry';
import { placeCollider } from '../pieces/transform';
import type { Snack } from '../sim/snacks';

/** Caixa até este tamanho é caixote e quebra. As grandes são cobertura de verdade. */
const LARGEST = 1.25;
const TOUCH = 0.06;

/** Troca as caixas pequenas por caixotes que quebram, menos as que seguram outra coisa em cima. */
export function weakenCrates(pieces: readonly Piece[], snacks: readonly Snack[]): Piece[] {
  const bodies = pieces.map((piece) => ({ piece, colliders: collidersOf(piece) }));
  return pieces.map((piece) => {
    if (piece.kind !== 'crate') return piece;
    const size = piece.size ?? 1;
    if (size > LARGEST) return piece;
    const lid = placeCollider(box(size, TOUCH * 2, size, 0, size - TOUCH), piece);
    const loaded = bodies.some((other) => other.piece !== piece && other.colliders.some((c) => c.minX < lid.maxX && c.maxX > lid.minX && c.minZ < lid.maxZ && c.maxZ > lid.minZ && c.minY < lid.maxY && c.minY > lid.minY));
    const served = snacks.some(({ at: [x, y, z] }) => x > lid.minX && x < lid.maxX && z > lid.minZ && z < lid.maxZ && Math.abs(y - lid.maxY) < 0.3);
    return loaded || served ? piece : { kind: 'fragile', look: 'caixote', at: piece.at, turn: piece.turn, size: [size, size, size] };
  });
}
