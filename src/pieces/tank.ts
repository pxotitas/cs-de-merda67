import { box, chamferBox, lathe, octagon } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Tanque de metal em pé. */
export interface Tank extends Placement {
  kind: 'tank';
  radius?: number;
  height?: number;
}

export const tank: PieceKind<Tank> = {
  colliders: ({ radius = 1.8, height = 3.6 }) => [
    ...octagon(radius, height),
    ...octagon(radius * 0.6, 0.4, height),
    box(0.5, height, 0.2, 0, 0, -radius - 0.02),
  ],
  build: ({ radius = 1.8, height = 3.6 }) => {
    const parts: Part[] = [
      { geometry: lathe([[radius, 0], [radius, height]], 10), material: 'metal' },
      { geometry: lathe([[radius, height - 0.02], [radius * 0.5, height + 0.4]], 10), material: 'metal' },
      { geometry: lathe([[radius + 0.06, height * 0.3], [radius + 0.06, height * 0.3 + 0.35]], 10), material: 'wool_red' },
    ];
    for (const x of [-0.22, 0.22]) {
      parts.push({ geometry: chamferBox(0.06, height, 0.06, 0.01, x, 0, -radius - 0.04), material: 'dark_planks' });
    }
    return parts;
  },
};
