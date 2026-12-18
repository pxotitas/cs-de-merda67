import type { SolidMaterial } from '../render/materials';
import { box, chamferBox } from './geometry';
import type { PieceKind, Placement } from './types';

/** Cabeceira no norte. */
export interface Bed extends Placement {
  kind: 'bed';
  cloth: SolidMaterial;
}

export const bed: PieceKind<Bed> = {
  colliders: () => [box(1.2, 0.62, 2.1), box(1.3, 1.1, 0.14, 0, 0, -1.05)],
  build: ({ cloth }) => [
    { geometry: chamferBox(1.24, 0.34, 2.1, 0.04), material: 'dark_planks' },
    { geometry: chamferBox(1.12, 0.26, 2, 0.08, 0, 0.32), material: 'wool_white' },
    { geometry: chamferBox(1.18, 0.1, 1.35, 0.04, 0, 0.54, 0.34), material: cloth },
    { geometry: chamferBox(0.8, 0.16, 0.36, 0.07, 0, 0.55, -0.72), material: 'plaster' },
    { geometry: chamferBox(1.34, 1.1, 0.14, 0.05, 0, 0, -1.05), material: 'oak_planks' },
  ],
};
