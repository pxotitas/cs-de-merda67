import { box, chamferBox, lathe } from './geometry';
import type { Part, PieceKind, Placement } from './types';

export interface Fence extends Placement {
  kind: 'fence';
  length: number;
}

export const fence: PieceKind<Fence> = {
  colliders: ({ length }) => [box(length, 1.05, 0.2)],
  build: ({ length }) => {
    const gaps = Math.max(1, Math.round(length / 1.2));
    const parts: Part[] = Array.from({ length: gaps + 1 }, (_, i) => ({
      geometry: lathe([[0.1, 0], [0.1, 0.92], [0.02, 1.1]], 6).translate(
        -length / 2 + (length * i) / gaps,
        0,
        0,
      ),
      material: 'dark_planks',
    }));
    for (const y of [0.32, 0.68]) {
      parts.push({ geometry: chamferBox(length, 0.11, 0.07, 0.02, 0, y), material: 'oak_planks' });
    }
    return parts;
  },
};
