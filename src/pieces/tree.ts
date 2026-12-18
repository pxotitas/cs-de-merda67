import { box, convex, lathe, seeded } from './geometry';
import type { Part, PieceKind, Placement } from './types';

export interface Tree extends Placement {
  kind: 'tree';
  height?: number;
  /** Copa com menos formas, pra árvore que só se vê de longe. */
  simple?: boolean;
}

export const tree: PieceKind<Tree> = {
  colliders: ({ height = 5 }) => {
    const r = height * 0.28;
    return [box(0.6, height * 0.6, 0.6), box(r * 1.5, r * 1.1, r * 1.5, 0, height * 0.72 - r * 0.5)];
  },
  build: ({ at, height = 5, simple }) => {
    const random = seeded(at[0], at[2]);
    const trunk = height * 0.6;
    const parts: Part[] = [
      { geometry: lathe([[0.48, 0], [0.3, 0.45], [0.22, trunk]], 6), material: 'oak_log_side' },
    ];
    const clump = (x: number, y: number, z: number, r: number) => {
      const points = [
        [0.62, -0.75],
        [1, -0.25],
        [0.95, 0.3],
        [0.5, 0.8],
      ].flatMap(([radius, level]) =>
        Array.from({ length: 7 }, (_, i) => {
          const a = (i / 7) * Math.PI * 2 + level;
          const wobble = radius * r * (0.88 + random() * 0.24);
          return [x + Math.cos(a) * wobble, y + level * r * 0.8, z + Math.sin(a) * wobble] as const;
        }),
      );
      parts.push({ geometry: convex(points), material: 'leaves' });
    };
    const r = height * 0.28;
    clump(0, height * 0.72, 0, r);
    for (let i = 0; i < (simple ? 0 : 3); i++) {
      const a = (i / 3) * Math.PI * 2 + random();
      clump(Math.cos(a) * r * 0.75, height * (0.6 + random() * 0.12), Math.sin(a) * r * 0.75, r * 0.7);
    }
    clump(0, height * 0.94, 0, r * 0.62);
    return parts;
  },
};
