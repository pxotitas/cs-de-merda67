import { box, lathe } from './geometry';
import type { PieceKind, Placement } from './types';

export interface Pot extends Placement {
  kind: 'pot';
  size?: number;
}

export const pot: PieceKind<Pot> = {
  colliders: ({ size = 1 }) => [box(0.7 * size, size, 0.7 * size)],
  build: ({ size: s = 1 }) => [
    { geometry: lathe([[0.2 * s, 0], [0.42 * s, 0.4 * s], [0.38 * s, 0.7 * s], [0.2 * s, 0.88 * s]], 8), material: 'clay' },
    { geometry: lathe([[0.28 * s, 0.86 * s], [0.28 * s, s]], 8), material: 'clay' },
  ],
};
