import { collidersOf, type Piece } from '../pieces';
import type { Snack } from '../sim/snacks';
import { isBreakable } from './breaks';

/** Caixa até este tamanho é caixote e quebra. As grandes são cobertura de verdade. */
const LARGEST = 1.25;
const TOUCH = 0.06;
const SNACK_TOUCH = 0.3;

/** Troca as caixas pequenas por caixotes que quebram, e firma tudo que segura outra coisa ou comida em cima. */
export function weaken(pieces: readonly Piece[], snacks: readonly Snack[]): Piece[] {
  const bodies = pieces.map(collidersOf);
  return pieces.map((piece, i) => {
    // vidro de janela nunca fica firme: a parede de cima faz parte da casa e se aguenta sozinha.
    if (piece.kind === 'fragile' && piece.look === 'vidro') return piece;
    const size = piece.kind === 'crate' ? (piece.size ?? 1) : 0;
    if (piece.kind === 'crate' ? size > LARGEST : !isBreakable(piece)) return piece;
    const holds = bodies[i].some((top) => {
      const over = (c: { minX: number; maxX: number; minZ: number; maxZ: number }) => c.minX < top.maxX && c.maxX > top.minX && c.minZ < top.maxZ && c.maxZ > top.minZ;
      return bodies.some((other, j) => j !== i && other.some((c) => over(c) && Math.abs(c.minY - top.maxY) < TOUCH))
        || snacks.some(({ at: [x, y, z] }) => over({ minX: x, maxX: x, minZ: z, maxZ: z }) && Math.abs(y - top.maxY) < SNACK_TOUCH);
    });
    if (piece.kind === 'crate') return holds ? piece : { kind: 'fragile', look: 'caixote', at: piece.at, turn: piece.turn, size: [size, size, size] };
    return holds ? { ...piece, steady: true } : piece;
  });
}
