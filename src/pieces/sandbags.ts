import { box, chamferBox, seeded } from './geometry';
import type { PieceKind, Placement } from './types';

export interface Sandbags extends Placement {
  kind: 'sandbags';
  length: number;
  rows?: number;
}

const BAG = { w: 0.62, h: 0.26, d: 0.4 };

export const sandbags: PieceKind<Sandbags> = {
  colliders: ({ length, rows = 4 }) => [box(length, rows * BAG.h * 0.9, 0.5)],
  build: ({ at, length, rows = 4 }) => {
    const random = seeded(at[0], at[2], length);
    return Array.from({ length: rows }, (_, row) => {
      const count = Math.max(1, Math.round(length / BAG.w) - (row % 2));
      return Array.from({ length: count }, (_, i) => {
        const bag = chamferBox(BAG.w, BAG.h, BAG.d, 0.09);
        bag.rotateY((random() - 0.5) * 0.25);
        bag.translate((i - (count - 1) / 2) * BAG.w * 0.97, row * BAG.h * 0.9, (random() - 0.5) * 0.06);
        return { geometry: bag, material: 'burlap' as const };
      });
    }).flat();
  },
};
