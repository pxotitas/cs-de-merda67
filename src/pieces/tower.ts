import { chamferBox, lathe, octagon } from './geometry';
import type { PieceKind, Placement } from './types';

export interface Tower extends Placement {
  kind: 'tower';
  height: number;
}

export const tower: PieceKind<Tower> = {
  colliders: ({ height }) => [
    ...octagon(1.8, height - 0.6),
    ...octagon(2.2, 2, height - 0.6),
    ...octagon(1.5, 1, height + 1.4),
    ...octagon(0.7, 2, height + 2.4),
    ...octagon(0.2, 1.5, height + 4),
  ],
  build: ({ height }) => [
    { geometry: lathe([[2, 0], [1.75, 0.7]], 8), material: 'stone_bricks_mossy' },
    { geometry: lathe([[1.75, 0.6], [1.6, height]], 8), material: 'stone_bricks' },
    { geometry: lathe([[1.7, height - 0.6], [2.1, height], [2.1, height + 0.5]], 8), material: 'stone' },
    { geometry: lathe([[2.4, height + 0.5], [2.3, height + 0.7], [1, height + 2.4], [0.05, height + 4.4]], 8), material: 'roof_tiles' },
    { geometry: chamferBox(0.12, 1.4, 0.12, 0.02, 0, height + 4.1), material: 'dark_planks' },
  ],
};
