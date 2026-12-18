import { chamferBox, lathe, octagon } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Moinho. As pás ficam no norte, altas o bastante pra passar por baixo. */
export interface Windmill extends Placement {
  kind: 'windmill';
}

const HEIGHT = 8;

export const windmill: PieceKind<Windmill> = {
  colliders: () => [
    ...octagon(2.5, 3),
    ...octagon(2.2, 3, 3),
    ...octagon(1.9, 2, 6),
    ...octagon(2.1, 0.7, HEIGHT),
    ...octagon(1.2, 2, HEIGHT + 0.7),
  ],
  build: () => {
    const parts: Part[] = [
      { geometry: lathe([[2.7, 0], [2.5, 0.9]], 8), material: 'cobblestone_mossy' },
      { geometry: lathe([[2.5, 0.8], [1.8, HEIGHT]], 8), material: 'plaster' },
      { geometry: lathe([[2.2, HEIGHT], [2.15, HEIGHT + 0.25], [0.1, HEIGHT + 2.6]], 8), material: 'roof_tiles' },
      { geometry: chamferBox(1.2, 2.2, 0.3, 0.05, 0, 0, -2.45), material: 'dark_planks' },
      { geometry: chamferBox(0.3, 0.3, 1.2, 0.05, 0, HEIGHT - 1.1, -2.2), material: 'dark_planks' },
    ];
    for (let i = 0; i < 4; i++) {
      const angle = (i * Math.PI) / 2 + 0.4;
      const arm = [
        { geometry: chamferBox(0.16, 4, 0.12, 0.02, 0, 0.1), material: 'dark_planks' as const },
        { geometry: chamferBox(0.85, 3, 0.05, 0.01, 0.45, 0.95), material: 'wool_white' as const },
      ];
      for (const part of arm) {
        part.geometry.rotateZ(angle).translate(0, HEIGHT - 0.95, -2.75);
        parts.push(part);
      }
    }
    return parts;
  },
};
