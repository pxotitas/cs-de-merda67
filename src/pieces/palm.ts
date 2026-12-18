import { box, convex, lathe, seeded } from './geometry';
import type { Part, PieceKind, Placement } from './types';

export interface Palm extends Placement {
  kind: 'palm';
  height?: number;
}

export const palm: PieceKind<Palm> = {
  colliders: ({ height = 5 }) => [box(0.45, height, 0.45)],
  build: ({ at, height = 5 }) => {
    const random = seeded(at[0], at[2]);
    const rings = Math.round(height / 0.6);
    const parts: Part[] = Array.from({ length: rings }, (_, i) => ({
      geometry: lathe([[0.2, 0], [0.27, height / rings]], 6).translate(0, (i * height) / rings, 0),
      material: 'oak_log_side',
    }));
    for (let i = 0; i < 8; i++) {
      const angle = (i / 8) * Math.PI * 2 + random() * 0.4;
      const length = 1.9 + random() * 0.5;
      const inner = [[0, 0.05, -0.12], [0, 0.05, 0.12], [0, 0.2, 0], [length * 0.6, 0.5, -0.36], [length * 0.6, 0.5, 0.36], [length * 0.6, 0.58, 0]] as const;
      const outer = [[length * 0.6, 0.5, -0.36], [length * 0.6, 0.5, 0.36], [length * 0.6, 0.58, 0], [length * 1.15, -0.25, 0], [length * 1.1, -0.15, 0.1]] as const;
      for (const points of [inner, outer]) {
        parts.push({ geometry: convex(points).rotateY(angle).translate(0, height - 0.15, 0), material: 'leaves', soft: true });
      }
    }
    return parts;
  },
};
