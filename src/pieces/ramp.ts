import type { SolidMaterial } from '../render/materials';
import { box, convex } from './geometry';
import type { Part, PieceKind, Placement, Size } from './types';

/** Rampa de surf: prisma com a quina no eixo norte-sul, pra deslizar dos dois lados. */
export interface Ramp extends Placement {
  kind: 'ramp';
  size: Size;
  material: SolidMaterial;
}

const STRIPE = 3;

export const ramp: PieceKind<Ramp> = {
  colliders: ({ size: [w, h, d] }) => [
    { ...box(w / 2, h, d, -w / 4), uphill: 'east' },
    { ...box(w / 2, h, d, w / 4), uphill: 'west' },
  ],
  build: ({ size: [w, h, d], material }) => {
    const count = Math.round(d / STRIPE);
    const step = d / count;
    return Array.from({ length: count }, (_, i): Part => {
      const z = -d / 2 + i * step;
      const points = [z, z + step].flatMap(
        (pz) =>
          [
            [-w / 2, 0, pz],
            [w / 2, 0, pz],
            [0, h, pz],
            [0, -1, pz],
          ] as [number, number, number][],
      );
      return { geometry: convex(points), material: i % 2 ? 'wool_white' : material };
    });
  },
};
