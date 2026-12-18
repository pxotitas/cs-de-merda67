import { box, convex, seeded } from './geometry';
import type { PieceKind, Placement, Size } from './types';

export interface Rock extends Placement {
  kind: 'rock';
  size: Size;
}

export const rock: PieceKind<Rock> = {
  colliders: ({ size: [w, h, d] }) => [box(w * 0.85, h * 0.92, d * 0.85)],
  build: ({ at, size: [w, h, d] }) => {
    const random = seeded(at[0], at[2], w);
    const rings = [
      [0.95, 0],
      [1, 0.4],
      [0.62, 1],
    ];
    const points = rings.flatMap(([radius, level]) =>
      Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2 + level;
        const r = radius * (0.85 + random() * 0.3);
        return [(Math.cos(a) * r * w) / 2, level * h * (0.9 + random() * 0.1), (Math.sin(a) * r * d) / 2] as const;
      }),
    );
    return [{ geometry: convex(points), material: 'stone' }];
  },
};
