import type { SolidMaterial } from '../render/materials';
import { box, chamferBox, lathe, octagon } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Guarda-sol com uma cadeira de praia. */
export interface Parasol extends Placement {
  kind: 'parasol';
  cloth: SolidMaterial;
}

export const parasol: PieceKind<Parasol> = {
  colliders: () => [box(0.12, 2.3, 0.12), ...octagon(1.5, 0.2, 2.02), ...octagon(0.85, 0.4, 2.2), box(0.62, 0.42, 1.3, 0.95, 0, -0.1), box(0.62, 0.9, 0.3, 0.95, 0, 0.5)],
  build: ({ cloth }) => [
    { geometry: lathe([[0.05, 0], [0.05, 2.4]], 6), material: 'wool_white' },
    { geometry: lathe([[1.5, 2.05], [0.85, 2.36], [0.08, 2.6]], 8), material: cloth },
    { geometry: chamferBox(0.6, 0.08, 1.2, 0.03, 0.95, 0.32, -0.1), material: 'wool_white' },
    { geometry: chamferBox(0.6, 0.6, 0.08, 0.03, 0.95, 0.34, 0.5), material: cloth },
    ...[0.7, 1.2].flatMap((x) => [-0.6, 0.4].map((z): Part => ({ geometry: chamferBox(0.06, 0.34, 0.06, 0.01, x, 0, z), material: 'oak_planks' }))),
  ],
};
