import { box, chamferBox } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Vagão de metrô. Dá pra passar por dentro: as portas ficam dos dois lados. */
export interface Train extends Placement {
  kind: 'train';
  length?: number;
}

const DOOR = 1.7;

/** Trechos de parede entre as duas portas de cada lado. */
function walls(length: number): [from: number, to: number][] {
  const half = length / 2;
  const door = length / 4;
  return [[-half, -door - DOOR / 2], [-door + DOOR / 2, door - DOOR / 2], [door + DOOR / 2, half]];
}

export const train: PieceKind<Train> = {
  colliders: ({ length = 11 }) => [
    box(2.9, 0.3, length),
    box(2.9, 0.35, length, 0, 2.75),
    ...[-1.36, 1.36].flatMap((x) => walls(length).map(([from, to]) => box(0.18, 2.5, to - from, x, 0.3, (from + to) / 2))),
    ...[-1, 1].map((end) => box(2.9, 2.5, 0.18, 0, 0.3, end * (length / 2 - 0.09))),
  ],
  build: ({ length = 11 }) => [
    { geometry: chamferBox(2.9, 0.3, length, 0.04), material: 'gun_dark' },
    { geometry: chamferBox(2.9, 0.35, length, 0.12, 0, 2.75), material: 'gun_metal' },
    ...[-1.36, 1.36].flatMap((x) => walls(length).flatMap(([from, to]): Part[] => [
      { geometry: chamferBox(0.16, 0.95, to - from, 0.02, x, 0.3, (from + to) / 2), material: 'plastic_blue' },
      { geometry: chamferBox(0.1, 0.95, to - from - 0.1, 0.02, x, 1.25, (from + to) / 2), material: 'water' },
      { geometry: chamferBox(0.16, 0.56, to - from, 0.02, x, 2.2, (from + to) / 2), material: 'gun_metal' },
    ])),
    ...[-1, 1].map((end): Part => ({ geometry: chamferBox(2.9, 2.5, 0.16, 0.04, 0, 0.3, end * (length / 2 - 0.09)), material: 'plastic_blue' })),
  ],
};
