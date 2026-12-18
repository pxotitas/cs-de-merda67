import type { SolidMaterial } from '../render/materials';
import { box, chamferBox, lathe } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Carro estacionado, com a frente pro norte. */
export interface Car extends Placement {
  kind: 'car';
  paint: SolidMaterial;
}

export const car: PieceKind<Car> = {
  colliders: () => [box(1.9, 1, 4.3), box(1.6, 0.56, 2.2, 0, 1, 0.2)],
  build: ({ paint }) => [
    { geometry: chamferBox(1.8, 0.62, 4.2, 0.12, 0, 0.36), material: paint },
    { geometry: chamferBox(1.5, 0.56, 2.1, 0.2, 0, 0.96, 0.2), material: 'water' },
    { geometry: chamferBox(1.3, 0.06, 1.6, 0.02, 0, 1.5, 0.2), material: paint },
    { geometry: chamferBox(1.84, 0.16, 0.2, 0.04, 0, 0.36, -2.06), material: 'gun_metal' },
    { geometry: chamferBox(1.84, 0.16, 0.2, 0.04, 0, 0.36, 2.06), material: 'gun_metal' },
    ...[-0.6, 0.6].map((x): Part => ({ geometry: chamferBox(0.28, 0.16, 0.06, 0.02, x, 0.7, -2.1), material: 'lantern' })),
    ...[-1, 1].flatMap((side) => [-1.35, 1.35].map((z): Part => ({ geometry: lathe([[0.36, -0.12], [0.36, 0.12]], 8).rotateZ(Math.PI / 2).translate(side * 0.82, 0.36, z), material: 'gun_dark' }))),
  ],
};
