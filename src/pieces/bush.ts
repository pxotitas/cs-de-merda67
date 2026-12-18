import { convex, seeded } from './geometry';
import type { PieceKind, Placement } from './types';

/** Só visual: dá pra atravessar e se esconder. */
export interface Bush extends Placement {
  kind: 'bush';
  size?: number;
}

export const bush: PieceKind<Bush> = {
  colliders: () => [],
  build: ({ at, size = 1 }) => {
    const random = seeded(at[0], at[2]);
    return Array.from({ length: 3 }, (_, n) => {
      const r = size * (0.42 + random() * 0.2);
      const cx = (n - 1) * size * 0.5;
      const cz = (random() - 0.5) * size * 0.4;
      const points = [
        [0.85, 0],
        [1, 0.5],
        [0.55, 1.25],
      ].flatMap(([radius, level]) =>
        Array.from({ length: 6 }, (_, i) => {
          const a = (i / 6) * Math.PI * 2 + level;
          const wobble = radius * r * (0.85 + random() * 0.3);
          return [cx + Math.cos(a) * wobble, level * r, cz + Math.sin(a) * wobble] as const;
        }),
      );
      return { geometry: convex(points), material: 'leaves' as const };
    });
  },
};
