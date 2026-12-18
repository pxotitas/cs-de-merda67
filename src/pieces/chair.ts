import { box, chamferBox } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Cadeira de plástico. Quem senta olha pra frente. */
export interface Chair extends Placement {
  kind: 'chair';
}

const SEAT = 0.44;

export const chair: PieceKind<Chair> = {
  colliders: () => [box(0.48, SEAT + 0.05, 0.48), box(0.48, 0.92, 0.1, 0, 0, 0.21)],
  build: () => {
    const parts: Part[] = [
      { geometry: chamferBox(0.46, 0.05, 0.46, 0.03, 0, SEAT), material: 'plastic_yellow' },
      { geometry: chamferBox(0.46, 0.1, 0.05, 0.03, 0, 0.8, 0.21), material: 'plastic_yellow' },
    ];
    for (const x of [-0.2, 0, 0.2]) parts.push({ geometry: chamferBox(0.07, 0.36, 0.04, 0.01, x, SEAT, 0.21), material: 'plastic_yellow' });
    for (const x of [-0.2, 0.2]) {
      for (const z of [-0.2, 0.2]) parts.push({ geometry: chamferBox(0.05, SEAT, 0.05, 0.01, x, 0, z), material: 'plastic_yellow' });
    }
    return parts;
  },
};
