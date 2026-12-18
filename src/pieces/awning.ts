import type { SolidMaterial } from '../render/materials';
import { box, convex } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Pano esticado entre duas paredes, fazendo sombra na rua. y é a altura das pontas. */
export interface Awning extends Placement {
  kind: 'awning';
  size: readonly [span: number, depth: number];
  cloth: SolidMaterial;
}

const SAG = 0.35;

export const awning: PieceKind<Awning> = {
  colliders: ({ size: [w, d] }) => [
    box(w, 0.2, d, 0, -0.2),
    box(w * 0.7, 0.25, d, 0, -0.4),
  ],
  build: ({ size: [w, d], cloth }) => {
    const points = [0, 0.25, 0.5, 0.75, 1].map((t) => [(t - 0.5) * w, -SAG * 4 * t * (1 - t)] as const);
    return points.slice(1).map(([x1, y1], i): Part => {
      const [x0, y0] = points[i];
      const corners = [-d / 2, d / 2].flatMap(
        (z) =>
          [
            [x0, y0, z],
            [x1, y1, z],
            [x0, y0 - 0.05, z],
            [x1, y1 - 0.05, z],
          ] as [number, number, number][],
      );
      return { geometry: convex(corners), material: i % 2 ? 'wool_white' : cloth };
    });
  },
};
