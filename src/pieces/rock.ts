import type { BufferGeometry } from 'three';
import { convex, seeded } from './geometry';
import { hug } from './hug';
import type { PieceKind, Placement, Size } from './types';

export interface Rock extends Placement {
  kind: 'rock';
  size: Size;
}

function shape({ at, size: [w, h, d] }: Rock): BufferGeometry {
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
  return convex(points);
}

export const rock: PieceKind<Rock> = {
  colliders: (piece) => hug(shape(piece), 3, 4),
  build: (piece) => [{ geometry: shape(piece), material: 'stone' }],
};
