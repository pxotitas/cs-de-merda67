import { box, chamferBox } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Estante encostada na parede do norte, aberta pro sul. */
export interface Shelf extends Placement {
  kind: 'shelf';
  width?: number;
}

export const shelf: PieceKind<Shelf> = {
  colliders: ({ width = 1.6 }) => [box(width, 2.1, 0.45)],
  build: ({ width: w = 1.6 }) => {
    const parts: Part[] = [{ geometry: chamferBox(w - 0.14, 2.06, 0.06, 0.01, 0, 0, -0.18), material: 'dark_planks' }];
    for (const x of [-w / 2 + 0.04, w / 2 - 0.04]) {
      parts.push({ geometry: chamferBox(0.08, 2.1, 0.45, 0.02, x), material: 'oak_planks' });
    }
    for (const y of [0, 0.65, 1.3, 2.02]) {
      parts.push({ geometry: chamferBox(w, 0.08, 0.45, 0.02, 0, y), material: 'oak_planks' });
    }
    parts.push(
      { geometry: chamferBox(w * 0.8, 0.42, 0.26, 0.01, -w * 0.05, 0.73, 0.02), material: 'books' },
      { geometry: chamferBox(w * 0.5, 0.42, 0.26, 0.01, w * 0.18, 1.38, 0.02), material: 'books' },
      { geometry: chamferBox(0.3, 0.3, 0.3, 0.05, -w * 0.28, 1.38), material: 'clay' },
      { geometry: chamferBox(w * 0.55, 0.4, 0.34, 0.06, -w * 0.12, 0.08), material: 'burlap' },
    );
    return parts;
  },
};
