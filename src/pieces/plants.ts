import type { CutoutMaterial } from '../render/materials';
import { crossedPlanes, seeded } from './geometry';
import type { PieceKind, Placement } from './types';

/** Espalha flores ou mato numa área. Só visual. */
export interface Plants extends Placement {
  kind: 'plants';
  area: readonly [width: number, depth: number];
  count: number;
  material: CutoutMaterial;
}

export const plants: PieceKind<Plants> = {
  colliders: () => [],
  build: ({ at, area: [w, d], count, material }) => {
    const random = seeded(at[0], at[2], count);
    return Array.from({ length: count }, () => {
      const size = 0.4 + random() * 0.25;
      const x = (random() - 0.5) * w;
      const z = (random() - 0.5) * d;
      return crossedPlanes(size, x, z, random() * Math.PI).map((geometry) => ({ geometry, material }));
    }).flat();
  },
};
