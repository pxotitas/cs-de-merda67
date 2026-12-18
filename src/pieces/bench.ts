import { box, chamferBox } from './geometry';
import type { PieceKind, Placement } from './types';

/** Banco comprido com encosto no sul. Dá pra se abaixar atrás. */
export interface Bench extends Placement {
  kind: 'bench';
  width?: number;
}

export const bench: PieceKind<Bench> = {
  colliders: ({ width = 2.4 }) => [box(width, 0.5, 0.5), box(width, 1.05, 0.1, 0, 0, 0.25), ...[-1, 1].map((side) => box(0.1, 1.05, 0.5, side * (width / 2 - 0.05)))],
  build: ({ width = 2.4 }) => [
    { geometry: chamferBox(width - 0.18, 0.09, 0.5, 0.02, 0, 0.41), material: 'oak_planks' },
    { geometry: chamferBox(width - 0.18, 0.55, 0.08, 0.02, 0, 0.48, 0.2), material: 'oak_planks' },
    { geometry: chamferBox(0.1, 1.05, 0.5, 0.02, -width / 2 + 0.05), material: 'dark_planks' },
    { geometry: chamferBox(0.1, 1.05, 0.5, 0.02, width / 2 - 0.05), material: 'dark_planks' },
  ],
};
