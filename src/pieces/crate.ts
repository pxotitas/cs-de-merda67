import { box, chamferBox } from './geometry';
import type { Part, PieceKind, Placement } from './types';

export interface Crate extends Placement {
  kind: 'crate';
  size?: number;
}

export const crate: PieceKind<Crate> = {
  colliders: ({ size = 1 }) => [box(size, size, size)],
  build: ({ size = 1 }) => {
    const t = size * 0.13;
    const edge = size / 2 - t / 2;
    const parts: Part[] = [
      { geometry: chamferBox(size * 0.9, size * 0.92, size * 0.9, 0.01, 0, size * 0.04), material: 'oak_planks' },
    ];
    const beam = (w: number, h: number, d: number, x: number, y: number, z: number) =>
      parts.push({ geometry: chamferBox(w, h, d, 0.025, x, y, z), material: 'dark_planks' });
    for (const a of [-edge, edge]) {
      for (const b of [-edge, edge]) beam(t, size, t, a, 0, b);
      for (const y of [0, size - t]) {
        beam(size - t * 2, t, t, 0, y, a);
        beam(t, t, size - t * 2, a, y, 0);
      }
    }
    return parts;
  },
};
