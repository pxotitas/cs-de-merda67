import type { SolidMaterial } from '../render/materials';
import { box, convex } from './geometry';
import type { PieceKind, Placement, Size } from './types';

/** Ponta de pirâmide, de quatro lados. Vai no alto de obelisco e de pirâmide. */
export interface Capstone extends Placement {
  kind: 'capstone';
  size: Size;
  material: SolidMaterial;
}

const STEPS = 4;

export const capstone: PieceKind<Capstone> = {
  colliders: ({ size: [w, h, d] }) =>
    Array.from({ length: STEPS }, (_, i) => {
      const reach = 1 - (i + 0.5) / STEPS;
      return box(w * reach, (h * (i + 1)) / STEPS, d * reach);
    }),
  build: ({ size: [w, h, d], material }) => [
    { geometry: convex([...[-w / 2, w / 2].flatMap((x): [number, number, number][] => [[x, 0, -d / 2], [x, 0, d / 2]]), [0, h, 0]]), material },
  ],
};
