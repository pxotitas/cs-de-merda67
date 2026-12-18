import { chamferBox, lathe, octagon } from './geometry';
import type { Part, PieceKind, Placement } from './types';

export interface Fountain extends Placement {
  kind: 'fountain';
}

const SIDES = 8;
const RADIUS = 2.3;

export const fountain: PieceKind<Fountain> = {
  colliders: () => [...octagon(RADIUS, 0.75), ...octagon(0.5, 1.5), ...octagon(0.95, 0.55, 1.5), ...octagon(0.26, 0.8, 2)],
  build: () => {
    const side = 2 * RADIUS * Math.tan(Math.PI / SIDES);
    const rim: Part[] = Array.from({ length: SIDES }, (_, i) => ({
      geometry: chamferBox(side + 0.12, 0.75, 0.42, 0.08, 0, 0, RADIUS - 0.2).rotateY((i / SIDES) * Math.PI * 2),
      material: i % 2 ? 'stone_bricks' : 'stone_bricks_mossy',
    }));
    return [
      ...rim,
      { geometry: lathe([[2.2, 0], [2.2, 0.55]], SIDES), material: 'water' },
      { geometry: lathe([[0.55, 0.4], [0.32, 0.9], [0.28, 1.6]], SIDES), material: 'stone' },
      { geometry: lathe([[0.3, 1.5], [0.95, 1.85], [0.98, 2]], SIDES), material: 'stone_bricks' },
      { geometry: lathe([[0.82, 1.9], [0.82, 2.03]], SIDES), material: 'water' },
      { geometry: lathe([[0.2, 1.9], [0.14, 2.35], [0.26, 2.5], [0.04, 2.8]], SIDES), material: 'stone' },
    ];
  },
};
