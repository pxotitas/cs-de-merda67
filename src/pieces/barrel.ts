import { box, lathe } from './geometry';
import type { PieceKind, Placement } from './types';

export interface Barrel extends Placement {
  kind: 'barrel';
}

export const barrel: PieceKind<Barrel> = {
  colliders: () => [box(0.76, 1.05, 0.76)],
  build: () => [
    { geometry: lathe([[0.34, 0], [0.43, 0.35], [0.43, 0.7], [0.34, 1.05]], 8, 1 / 1.05), material: 'barrel' },
    { geometry: lathe([[0.29, 1], [0.28, 1.06]], 8), material: 'dark_planks' },
  ],
};
