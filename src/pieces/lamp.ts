import { box, chamferBox, lathe } from './geometry';
import type { PieceKind, Placement } from './types';

export interface Lamp extends Placement {
  kind: 'lamp';
}

export const lamp: PieceKind<Lamp> = {
  colliders: () => [box(0.2, 2.9, 0.2), box(0.46, 0.65, 0.46, 0, 2.28)],
  build: () => [
    { geometry: lathe([[0.3, 0], [0.22, 0.3]], 6), material: 'stone_bricks' },
    { geometry: lathe([[0.1, 0.25], [0.07, 2.3]], 6), material: 'dark_planks' },
    { geometry: chamferBox(0.42, 0.07, 0.42, 0.02, 0, 2.28), material: 'metal' },
    { geometry: lathe([[0.15, 2.35], [0.22, 2.72]], 6, 2), material: 'lantern' },
    { geometry: lathe([[0.32, 2.7], [0.06, 2.98]], 6), material: 'metal' },
  ],
};
