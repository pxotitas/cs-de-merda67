import type { SolidMaterial } from '../render/materials';
import { convex, seeded } from './geometry';
import type { PieceKind, Placement } from './types';

/** Caminho no chão com a borda irregular. Só visual. */
export interface Floor extends Placement {
  kind: 'floor';
  size: readonly [width: number, depth: number];
  material: SolidMaterial;
  layer?: number;
}

export const floor: PieceKind<Floor> = {
  colliders: () => [],
  build: ({ at, size: [w, d], material, layer = 1 }) => {
    const random = seeded(at[0], at[2], w, d);
    const top = 0.012 * layer;
    const cut = () => 0.25 + random() * 0.6;
    const corners = [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ] as const;
    const points = corners.flatMap(([sx, sz]) => {
      const x = (sx * w) / 2;
      const z = (sz * d) / 2;
      return [
        [x - sx * cut(), z],
        [x, z - sz * cut()],
      ].flatMap(([px, pz]) => [[px, top, pz] as const, [px, -0.1, pz] as const]);
    });
    return [{ geometry: convex(points), material }];
  },
};
