import { box, chamferBox, lathe, octagon } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Boneco de neve. */
export interface Snowman extends Placement {
  kind: 'snowman';
}

export const snowman: PieceKind<Snowman> = {
  colliders: () => [...octagon(0.62, 0.95), ...octagon(0.46, 0.7, 0.95), box(0.66, 0.95, 0.66, 0, 1.6), box(0.14, 0.14, 0.4, 0, 1.78, -0.4)],
  build: () => [
    { geometry: lathe([[0.4, 0], [0.62, 0.25], [0.62, 0.65], [0.42, 0.95]], 8), material: 'snow' },
    { geometry: lathe([[0.36, 0.9], [0.46, 1.1], [0.46, 1.4], [0.3, 1.62]], 8), material: 'snow' },
    { geometry: chamferBox(0.52, 0.48, 0.52, 0.12, 0, 1.6), material: 'snow' },
    { geometry: chamferBox(0.66, 0.06, 0.66, 0.02, 0, 2.04), material: 'gun_dark' },
    { geometry: chamferBox(0.42, 0.34, 0.42, 0.04, 0, 2.1), material: 'gun_dark' },
    { geometry: chamferBox(0.1, 0.1, 0.34, 0.04, 0, 1.78, -0.4), material: 'plastic_orange' },
    ...[-0.12, 0.12].map((x): Part => ({ geometry: chamferBox(0.07, 0.07, 0.03, 0.01, x, 1.92, -0.265), material: 'gun_dark' })),
    { geometry: chamferBox(0.62, 0.12, 0.62, 0.05, 0, 1.54), material: 'wool_red' },
  ],
};
