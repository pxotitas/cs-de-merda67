import type { SolidMaterial } from '../render/materials';
import { chamferBox } from './geometry';
import type { PieceKind, Placement } from './types';

export interface Rug extends Placement {
  kind: 'rug';
  size: readonly [width: number, depth: number];
  cloth: SolidMaterial;
}

export const rug: PieceKind<Rug> = {
  colliders: () => [],
  build: ({ size: [w, d], cloth }) => [
    { geometry: chamferBox(w, 0.03, d, 0.01), material: 'wool_white' },
    { geometry: chamferBox(w - 0.2, 0.04, d - 0.2, 0.01), material: cloth },
    { geometry: chamferBox(w - 0.8, 0.05, d - 0.8, 0.01), material: 'wool_white' },
    { geometry: chamferBox(w - 1, 0.06, d - 1, 0.01), material: cloth },
  ],
};
