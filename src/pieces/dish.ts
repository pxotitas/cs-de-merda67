import { box, chamferBox, lathe } from './geometry';
import type { PieceKind, Placement } from './types';

/** Antena parabólica, apontada pro alto e pra frente. */
export interface Dish extends Placement {
  kind: 'dish';
}

const CENTER = 1.35;
const TILT = -0.8;

export const dish: PieceKind<Dish> = {
  colliders: () => [box(0.4, 1.2, 0.4), box(1.9, 0.75, 0.9, 0, 0.7, -0.4), box(1.9, 0.8, 1.1, 0, 1.2, 0.2), box(0.5, 0.7, 0.6, 0, 1.4, -0.6)],
  build: () => [
    { geometry: lathe([[0.22, 0], [0.16, 0.12]], 6), material: 'stone' },
    { geometry: lathe([[0.06, 0.1], [0.06, 1.3]], 6), material: 'metal' },
    { geometry: lathe([[0.25, 0], [0.95, 0.26], [0.95, 0.3]], 10).rotateX(TILT).translate(0, CENTER - 0.15, 0), material: 'wool_white' },
    { geometry: chamferBox(0.04, 0.75, 0.04, 0.01, 0, 0.25).rotateX(TILT).translate(0, CENTER - 0.15, 0), material: 'metal' },
    { geometry: chamferBox(0.14, 0.14, 0.14, 0.04, 0, 0.95).rotateX(TILT).translate(0, CENTER - 0.15, 0), material: 'plastic_orange' },
  ],
};
