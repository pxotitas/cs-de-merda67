import type { SolidMaterial } from '../render/materials';
import { box, chamferBox, convex, lathe } from './geometry';
import type { PieceKind, Placement } from './types';

/** Mastro com bandeira comprida. */
export interface Flag extends Placement {
  kind: 'flag';
  cloth: SolidMaterial;
  height?: number;
}

export const flag: PieceKind<Flag> = {
  colliders: ({ height = 5 }) => [box(0.2, height, 0.2), box(1.5, 1.9, 0.1, 0.75, height - 2.1)],
  build: ({ cloth, height = 5 }) => [
    { geometry: lathe([[0.2, 0], [0.12, 0.2]], 6), material: 'stone' },
    { geometry: lathe([[0.07, 0.1], [0.05, height]], 6), material: 'dark_planks' },
    { geometry: chamferBox(0.16, 0.16, 0.16, 0.05, 0, height - 0.08), material: 'hay' },
    { geometry: convex([-0.03, 0.03].flatMap((z): [number, number, number][] => [[0.04, height - 0.2, z], [1.45, height - 0.35, z], [1.45, height - 1.7, z], [0.04, height - 2.05, z]])), material: cloth },
  ],
};
