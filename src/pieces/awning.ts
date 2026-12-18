import type { SolidMaterial } from '../render/materials';
import { box, chamferBox, convex } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Pano esticado fazendo sombra na rua. y é a altura das pontas, que ficam presas em paredes ou em estacas. */
export interface Awning extends Placement {
  kind: 'awning';
  size: readonly [span: number, depth: number];
  cloth: SolidMaterial;
  /** Quatro estacas até o chão, pra quando não há parede dos dois lados. */
  legs?: boolean;
}

const SAG = 0.35;
const LEG = 0.12;

const corners = ([w, d]: Awning['size']) => [-1, 1].flatMap((x) => [-1, 1].map((z) => [(x * (w - LEG - 0.04)) / 2, (z * (d - LEG - 0.04)) / 2] as const));

export const awning: PieceKind<Awning> = {
  colliders: ({ at: [, y], size: [w, d], legs }) => [
    ...(legs ? corners([w, d]).map(([x, z]) => box(LEG, y, LEG, x, -y, z)) : []),
    box(w, 0.2, d, 0, -0.2),
    box(w * 0.7, 0.25, d, 0, -0.4),
  ],
  build: ({ at: [, height], size: [w, d], cloth, legs }) => {
    const stakes = legs ? corners([w, d]).map(([x, z]): Part => ({ geometry: chamferBox(LEG, height + 0.06, LEG, 0.02, x, -height, z), material: 'dark_planks' })) : [];
    const points = [0, 0.25, 0.5, 0.75, 1].map((t) => [(t - 0.5) * w, -SAG * 4 * t * (1 - t)] as const);
    const cloths = points.slice(1).map(([x1, y1], i): Part => {
      const [x0, y0] = points[i];
      const edge = [-d / 2, d / 2].flatMap(
        (z) =>
          [
            [x0, y0, z],
            [x1, y1, z],
            [x0, y0 - 0.05, z],
            [x1, y1 - 0.05, z],
          ] as [number, number, number][],
      );
      return { geometry: convex(edge), material: i % 2 ? 'wool_white' : cloth };
    });
    return [...stakes, ...cloths];
  },
};
