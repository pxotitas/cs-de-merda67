import { box, chamferBox, lathe } from './geometry';
import type { Part, PieceKind, Placement } from './types';

export interface Table extends Placement {
  kind: 'table';
  width?: number;
  stools?: boolean;
}

const TOP = 0.78;

export const table: PieceKind<Table> = {
  colliders: ({ width = 2, stools }) => [
    box(width, TOP + 0.1, 0.95),
    ...(stools ? [-0.95, 0.95].map((z) => box(0.42, 0.5, 0.42, 0, 0, z)) : []),
  ],
  build: ({ width = 2, stools }) => {
    const parts: Part[] = [
      { geometry: chamferBox(width, 0.1, 0.95, 0.04, 0, TOP), material: 'oak_planks' },
      { geometry: lathe([[0.07, 0], [0.12, 0.08], [0.11, 0.16], [0.05, 0.22], [0.07, 0.27]], 7).translate(width * 0.25, TOP + 0.1, 0), material: 'clay' },
    ];
    for (const x of [-width / 2 + 0.15, width / 2 - 0.15]) {
      parts.push(
        { geometry: chamferBox(0.13, TOP, 0.13, 0.03, x), material: 'dark_planks' },
        { geometry: chamferBox(0.13, 0.1, 0.8, 0.03, x), material: 'dark_planks' },
      );
    }
    for (const z of stools ? [-0.95, 0.95] : []) {
      parts.push({ geometry: chamferBox(0.42, 0.08, 0.42, 0.03, 0, 0.42, z), material: 'oak_planks' });
      for (const [x, dz] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) {
        parts.push({ geometry: chamferBox(0.07, 0.43, 0.07, 0.01, x, 0, z + dz), material: 'dark_planks' });
      }
    }
    return parts;
  },
};
