import { convex, seeded } from './geometry';
import type { PieceKind, Placement } from './types';

/** Cerca viva alta. Só visual: dá pra entrar e sumir dentro dela. */
export interface Hedge extends Placement {
  kind: 'hedge';
  length: number;
  height?: number;
}

export const hedge: PieceKind<Hedge> = {
  colliders: () => [],
  build: ({ at, length, height = 2.1 }) => {
    const random = seeded(at[0], at[2], length);
    const count = Math.max(1, Math.round(length / 0.8));
    return Array.from({ length: count }, (_, n) => {
      const cx = (n - (count - 1) / 2) * (length / count);
      const h = height * (0.88 + random() * 0.24);
      const points = [[0.62, 0], [0.72, 0.4], [0.66, 0.8], [0.38, 1]].flatMap(([radius, level]) =>
        Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2 + level;
          const r = radius * (0.88 + random() * 0.24);
          return [cx + Math.cos(a) * r, level * h, Math.sin(a) * r] as const;
        }),
      );
      return { geometry: convex(points), material: 'leaves' as const };
    });
  },
};
