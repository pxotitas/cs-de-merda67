import { box, chamferBox, convex } from './geometry';
import type { PieceKind, Placement } from './types';

/** Caixão com a tampa entreaberta. */
export interface Coffin extends Placement {
  kind: 'coffin';
}

export const coffin: PieceKind<Coffin> = {
  colliders: () => [box(0.95, 0.62, 2.1), box(0.9, 0.2, 2, 0.16, 0.6)],
  build: () => [
    { geometry: convex([-0.28, 0.28].flatMap((x) => [0, 0.55].flatMap((y): [number, number, number][] => [[x, y, -1], [x * 1.65, y, -0.45], [x * 1.1, y, 1]]))), material: 'dark_planks' },
    { geometry: convex([-0.26, 0.26].flatMap((x) => [0.58, 0.68].flatMap((y): [number, number, number][] => [[x + 0.16, y, -0.95], [x * 1.65 + 0.16, y, -0.42], [x * 1.1 + 0.16, y, 0.98]]))), material: 'oak_planks' },
    { geometry: chamferBox(0.08, 0.04, 0.7, 0.01, 0.16, 0.67, -0.2), material: 'hay' },
    { geometry: chamferBox(0.34, 0.04, 0.08, 0.01, 0.16, 0.67, -0.34), material: 'hay' },
  ],
};
