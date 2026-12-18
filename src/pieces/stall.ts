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
const FRONT = -DEPTH / 2 - 0.35;
const BACK = DEPTH / 2 + 0.1;
const FRONT_HEIGHT = 2.35;
const BACK_HEIGHT = 2.9;
const STEPS = 4;

export const stall: PieceKind<Stall> = {
  colliders: ({ width }) => [
    box(width, 0.95, 0.6, 0, 0, -0.6),
    ...[-width / 2 + 0.1, width / 2 - 0.1].flatMap((x) => [-0.85, 0.85].map((z) => box(0.14, 2.4, 0.14, x, 0, z))),
    // O toldo é inclinado; degraus baixos acompanham o pano.
    ...Array.from({ length: STEPS }, (_, i) => {
      const depth = (BACK - FRONT) / STEPS;
      const rise = (BACK_HEIGHT - FRONT_HEIGHT) / STEPS;
      return box(width + 0.3, rise + 0.08, depth, 0, FRONT_HEIGHT + rise * i, FRONT + depth * (i + 0.5));
    }),
    box(width + 0.3, 0.36, 0.1, 0, FRONT_HEIGHT - 0.32, FRONT),
  ],
  build: ({ width, cloth }) => {
    const parts: Part[] = [
      { geometry: chamferBox(width - 0.1, 0.8, 0.45, 0.03, 0, 0, -0.6), material: 'oak_planks' },
      { geometry: chamferBox(width + 0.1, 0.13, 0.7, 0.04, 0, 0.8, -0.6), material: 'dark_planks' },
    ];
    for (const x of [-width / 2 + 0.1, width / 2 - 0.1]) {
      for (const [z, h] of [[-0.85, 2.4], [0.85, 2.82]]) {
        parts.push({ geometry: lathe([[0.08, 0], [0.07, h]], 6).translate(x, 0, z), material: 'dark_planks' });
      }
    }
    const stripes = Math.round(width / 0.5);
    const step = (width + 0.3) / stripes;
    for (let i = 0; i < stripes; i++) {
      const a = -(width + 0.3) / 2 + step * i;
      const b = a + step;
      const material = i % 2 ? 'wool_white' : cloth;
      const slope = [a, b].flatMap(
        (x) =>
          [
            [x, FRONT_HEIGHT, FRONT],
            [x, FRONT_HEIGHT + 0.06, FRONT],
            [x, BACK_HEIGHT, BACK],
            [x, BACK_HEIGHT + 0.06, BACK],
          ] as [number, number, number][],
      );
      const flap = [FRONT, FRONT + 0.05].flatMap(
        (z) =>
          [
            [a, FRONT_HEIGHT + 0.04, z],
            [b, FRONT_HEIGHT + 0.04, z],
            [a, FRONT_HEIGHT - 0.18, z],
            [b, FRONT_HEIGHT - 0.18, z],
            [(a + b) / 2, FRONT_HEIGHT - 0.32, z],
          ] as [number, number, number][],
      );
      parts.push({ geometry: convex(slope), material }, { geometry: convex(flap), material });
    }
    return parts;
  },
};
