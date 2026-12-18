import { box, chamferBox, lathe } from './geometry';
import type { PieceKind, Placement } from './types';

export interface Tomb extends Placement {
  kind: 'tomb';
}

export const tomb: PieceKind<Tomb> = {
  colliders: () => [box(0.8, 1.15, 0.3), box(0.9, 0.2, 1.7, 0, 0, -0.8)],
  build: () => [
    { geometry: chamferBox(0.8, 0.8, 0.22), material: 'stone_bricks_mossy' },
    { geometry: lathe([[0.4, -0.11], [0.4, 0.11]], 8).rotateX(Math.PI / 2).translate(0, 0.78, 0), material: 'stone_bricks_mossy' },
    { geometry: chamferBox(0.9, 0.16, 1.7, 0.05, 0, 0, -0.8), material: 'dirt' },
  ],
};
