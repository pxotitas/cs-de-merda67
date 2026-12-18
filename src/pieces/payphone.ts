import { box, chamferBox, lathe } from './geometry';
import type { PieceKind, Placement } from './types';

/** Orelhão. O telefone fica virado pra frente. */
export interface Payphone extends Placement {
  kind: 'payphone';
}

const HOOD = 1.2;

export const payphone: PieceKind<Payphone> = {
  colliders: () => [box(0.2, 2.2, 0.2, 0, 0, 0.36), box(0.98, 1, 0.94, 0, HOOD)],
  build: () => [
    { geometry: lathe([[0.2, 0], [0.14, 0.1]], 6).translate(0, 0, 0.36), material: 'stone' },
    { geometry: lathe([[0.07, 0], [0.07, 2]], 6).translate(0, 0, 0.36), material: 'metal' },
    { geometry: chamferBox(0.96, 0.62, 0.1, 0.04, 0, HOOD + 0.04, 0.36), material: 'plastic_orange' },
    { geometry: chamferBox(0.1, 0.7, 0.78, 0.04, -0.43, HOOD, 0.02), material: 'plastic_orange' },
    { geometry: chamferBox(0.1, 0.7, 0.78, 0.04, 0.43, HOOD, 0.02), material: 'plastic_orange' },
    { geometry: chamferBox(0.98, 0.3, 0.92, 0.14, 0, HOOD + 0.64), material: 'plastic_orange' },
    { geometry: chamferBox(0.3, 0.44, 0.14, 0.04, 0, HOOD + 0.1, 0.26), material: 'plastic_blue' },
    { geometry: chamferBox(0.07, 0.3, 0.08, 0.02, -0.1, HOOD + 0.2, 0.16), material: 'gun_dark' },
    { geometry: chamferBox(0.12, 0.14, 0.03, 0.01, 0.06, HOOD + 0.2, 0.18), material: 'gun_metal' },
  ],
};
