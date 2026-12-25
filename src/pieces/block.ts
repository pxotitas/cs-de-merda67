import type { SolidMaterial } from '../render/materials';
import { box, chamferBox, DEFAULT_CUT } from './geometry';
import type { PieceKind, Placement, Size } from './types';

export interface Block extends Placement {
  kind: 'block';
  size: Size;
  material: SolidMaterial;
  cut?: number;
}

/** Peça grande costuma encostar em outra, e quina cortada ali vira fresta. */
const LARGE = 4;

export const blockCut = ({ size, cut }: Pick<Block, 'size' | 'cut'>): number => cut ?? (Math.max(...size) >= LARGE ? 0 : DEFAULT_CUT);

export const block: PieceKind<Block> = {
  colliders: ({ size: [w, h, d], material }) => (material === 'water' ? [] : [box(w, h, d)]),
  build: (piece) => [{ geometry: chamferBox(...piece.size, blockCut(piece)), material: piece.material }],
};
