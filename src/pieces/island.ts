import type { SolidMaterial } from '../render/materials';
import { box, chamferBox, convex, seeded } from './geometry';
import type { PieceKind, Placement } from './types';

/** Ilha flutuante. O topo plano fica em y; a rocha desce dali. */
export interface Island extends Placement {
  kind: 'island';
  size: readonly [width: number, depth: number];
  top: SolidMaterial;
}

export const island: PieceKind<Island> = {
  colliders: ({ size: [w, d] }) => [box(w, 1.2, d, 0, -1.2)],
  build: ({ at, size: [w, d], top }) => {
    const random = seeded(at[0], at[2], w);
    const depth = Math.min(w, d) * 0.55;
    const ring = (y: number, scale: number) =>
      [[-1, -0.6], [-0.6, -1], [0.6, -1], [1, -0.6], [1, 0.6], [0.6, 1], [-0.6, 1], [-1, 0.6]].map(([x, z]) => {
        const s = (scale * (0.85 + random() * 0.2)) / 2;
        return [x * w * s, y, z * d * s] as const;
      });
    return [
      { geometry: chamferBox(w, 0.4, d, 0.08, 0, -0.4), material: top },
      { geometry: chamferBox(w - 0.1, 0.85, d - 0.1, 0.2, 0, -1.2), material: 'dirt' },
      { geometry: convex([...ring(-1.1, 0.98), ...ring(-1.1 - depth * 0.5, 0.65), ...ring(-1.1 - depth, 0.15)], 0.5), material: 'stone' },
    ];
  },
};
