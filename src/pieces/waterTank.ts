import { box, chamferBox, lathe, octagon } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Caixa d'água azul. Com legs, fica em cima de quatro pilares. */
export interface WaterTank extends Placement {
  kind: 'waterTank';
  /** Altura dos pilares. 0 é direto no chão ou na laje. */
  legs?: number;
}

const SLAB = 0.2;
const CORNERS = [-0.75, 0.75];

export const waterTank: PieceKind<WaterTank> = {
  colliders: ({ legs = 0 }) => [
    ...octagon(0.98, 1.2, legs + SLAB),
    ...octagon(0.6, 0.2, legs + SLAB + 1.2),
    box(2, SLAB, 2, 0, legs),
    ...(legs > 0 ? CORNERS.flatMap((x) => CORNERS.map((z) => box(0.3, legs, 0.3, x, 0, z))) : []),
  ],
  build: ({ legs = 0 }) => {
    const base = legs + SLAB;
    const parts: Part[] = [
      { geometry: chamferBox(2, SLAB, 2, 0.04, 0, legs), material: 'stone' },
      { geometry: lathe([[0.78, base], [0.92, base + 1]], 10), material: 'plastic_blue' },
      { geometry: lathe([[0.98, base + 0.98], [0.98, base + 1.1], [0.35, base + 1.32]], 10), material: 'plastic_blue' },
    ];
    for (const x of legs > 0 ? CORNERS : []) {
      for (const z of CORNERS) parts.push({ geometry: chamferBox(0.28, legs, 0.28, 0.04, x, 0, z), material: 'stone' });
    }
    return parts;
  },
};
