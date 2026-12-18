import { box, lathe } from './geometry';
import type { PieceKind, Placement } from './types';

export interface Barrel extends Placement {
  kind: 'barrel';
}

export const barrel: PieceKind<Barrel> = {
  colliders: () => [box(0.76, 1.05, 0.76)],
  build: () => [
    { geometry: lathe([[0.34, 0], [0.43, 0.35], [0.43, 0.7], [0.34, 1.02]], 8, 1.5), material: 'oak_planks' },
    { geometry: lathe([[0.4, 0.14], [0.425, 0.24]], 8), material: 'metal' },
    { geometry: lathe([[0.425, 0.8], [0.4, 0.9]], 8), material: 'metal' },
    { geometry: lathe([[0.3, 1.0], [0.28, 1.05]], 8), material: 'dark_planks' },
  ],
};
