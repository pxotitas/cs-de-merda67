import type { SolidMaterial } from '../render/materials';
import { box, chamferBox } from './geometry';
import type { PieceKind, Placement, Size } from './types';

export interface Block extends Placement {
  kind: 'block';
  size: Size;
  material: SolidMaterial;
  cut?: number;
}

export const block: PieceKind<Block> = {
  colliders: ({ size: [w, h, d] }) => [box(w, h, d)],
  build: ({ size: [w, h, d], material, cut }) => [{ geometry: chamferBox(w, h, d, cut), material }],
};
