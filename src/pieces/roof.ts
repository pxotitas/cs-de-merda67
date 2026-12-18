import type { SolidMaterial } from '../render/materials';
import { box, chamferBox, convex } from './geometry';
import type { PieceKind, Placement, Size } from './types';

/** Telhado de duas águas, com a cumeeira no eixo norte-sul. */
export interface Roof extends Placement {
  kind: 'roof';
  size: Size;
  material: SolidMaterial;
  gable: SolidMaterial;
}

export const roof: PieceKind<Roof> = {
  colliders: ({ size: [w, h, d] }) => [
    { ...box(w / 2, h, d, -w / 4), uphill: 'east' },
    { ...box(w / 2, h, d, w / 4), uphill: 'west' },
  ],
  build: ({ size: [w, h, d], material, gable }) => {
    const thick = 0.22;
    const half = w / 2;
    const slab = (side: number) =>
      convex(
        [-d / 2, d / 2].flatMap(
          (z) =>
            [
              [side * half, 0, z],
              [side * half, thick, z],
              [0, h, z],
              [0, h - thick, z],
            ] as [number, number, number][],
        ),
      );
    const inner = d / 2 - 0.35;
    const reach = half - 0.3;
    const under = ((h - thick) * 0.3) / half + 0.04;
    const filling = convex(
      [-inner, inner].flatMap(
        (z) =>
          [
            [-reach, 0, z],
            [reach, 0, z],
            [-reach, under, z],
            [reach, under, z],
            [0, h - thick + 0.04, z],
          ] as [number, number, number][],
      ),
    );
    return [
      { geometry: slab(-1), material },
      { geometry: slab(1), material },
      { geometry: filling, material: gable },
      { geometry: chamferBox(0.34, 0.22, d + 0.1, 0.08, 0, h - 0.1), material: 'dark_planks' },
    ];
  },
};
