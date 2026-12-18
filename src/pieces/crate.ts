import { box, chamferBox, projectUv } from './geometry';
import type { PieceKind, Placement } from './types';

export interface Crate extends Placement {
  kind: 'crate';
  size?: number;
}

export const crate: PieceKind<Crate> = {
  colliders: ({ size = 1 }) => [box(size, size, size)],
  build: ({ size = 1 }) => [
    { geometry: projectUv(chamferBox(size, size, size), 1 / size), material: 'crate' },
  ],
};
