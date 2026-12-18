import { box, lathe } from './geometry';
import type { PieceKind, Placement } from './types';

/** Leva tiro e explode, então não entra na malha do mapa. A faixa vermelha avisa. */
export interface Barrel extends Placement {
  kind: 'barrel';
}

export const barrel: PieceKind<Barrel> = {
  colliders: () => [box(0.78, 1.05, 0.78)],
  build: () => [
    { geometry: lathe([[0.34, 0], [0.43, 0.35], [0.43, 0.7], [0.34, 1.05]], 8, 1 / 1.05), material: 'barrel' },
    { geometry: lathe([[0.436, 0.44], [0.436, 0.62]], 8), material: 'wool_red' },
    { geometry: lathe([[0.29, 1], [0.28, 1.06]], 8), material: 'dark_planks' },
  ],
};
