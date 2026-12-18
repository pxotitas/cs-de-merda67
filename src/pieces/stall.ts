import type { SolidMaterial } from '../render/materials';
import { box, chamferBox, convex, lathe } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Barraca de feira, com balcão na frente (norte) e toldo listrado. */
export interface Stall extends Placement {
  kind: 'stall';
  width: number;
  cloth: SolidMaterial;
}

const DEPTH = 2;

export const stall: PieceKind<Stall> = {
  colliders: ({ width }) => [
    box(width, 0.95, 0.6, 0, 0, -0.6),
    box(0.14, 2.4, 0.14, -width / 2 + 0.1, 0, 0.85),
    box(0.14, 2.4, 0.14, width / 2 - 0.1, 0, 0.85),
  ],
  build: ({ width, cloth }) => {
    const parts: Part[] = [
      { geometry: chamferBox(width - 0.1, 0.8, 0.45, 0.03, 0, 0, -0.6), material: 'oak_planks' },
      { geometry: chamferBox(width + 0.1, 0.13, 0.7, 0.04, 0, 0.8, -0.6), material: 'dark_planks' },
    ];
    for (const x of [-width / 2 + 0.1, width / 2 - 0.1]) {
      for (const [z, h] of [[-0.85, 2.15], [0.85, 2.65]]) {
        parts.push({ geometry: lathe([[0.08, 0], [0.07, h]], 6).translate(x, 0, z), material: 'dark_planks' });
      }
    }
    const stripes = Math.round(width / 0.5);
    const step = (width + 0.3) / stripes;
    const front = -DEPTH / 2 - 0.35;
    const back = DEPTH / 2 + 0.1;
    for (let i = 0; i < stripes; i++) {
      const a = -(width + 0.3) / 2 + step * i;
      const b = a + step;
      const material = i % 2 ? 'wool_white' : cloth;
      const slope = [a, b].flatMap(
        (x) =>
          [
            [x, 2.1, front],
            [x, 2.16, front],
            [x, 2.68, back],
            [x, 2.74, back],
          ] as [number, number, number][],
      );
      const flap = [front, front + 0.05].flatMap(
        (z) =>
          [
            [a, 2.14, z],
            [b, 2.14, z],
            [a, 1.92, z],
            [b, 1.92, z],
            [(a + b) / 2, 1.78, z],
          ] as [number, number, number][],
      );
      parts.push({ geometry: convex(slope), material }, { geometry: convex(flap), material });
    }
    return parts;
  },
};
