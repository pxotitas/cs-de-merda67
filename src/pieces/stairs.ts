import type { SolidMaterial } from '../render/materials';
import { box, chamferBox, convex } from './geometry';
import type { PieceKind, Placement, Size } from './types';

/** Sobe para o norte. O collider é uma rampa lisa, pra câmera não tremer. */
export interface Stairs extends Placement {
  kind: 'stairs';
  size: Size;
  material: SolidMaterial;
  smooth?: boolean;
}

export const stairs: PieceKind<Stairs> = {
  colliders: ({ size: [w, h, d] }) => [{ ...box(w, h, d), uphill: 'north' }],
  build: ({ size: [w, h, d], material, smooth }) => {
    if (smooth) {
      const x = w / 2;
      const z = d / 2;
      const points = [-x, x].flatMap(
        (px) => [[px, 0, z], [px, 0, -z], [px, h, -z]] as [number, number, number][],
      );
      return [{ geometry: convex(points), material }];
    }
    const count = Math.max(1, Math.round(h / 0.25));
    const rise = h / count;
    const run = d / count;
    return Array.from({ length: count }, (_, i) => ({
      geometry: chamferBox(w, rise * (i + 1), run + 0.02, 0.03, 0, 0, d / 2 - run * (i + 0.5)),
      material,
    }));
  },
};
