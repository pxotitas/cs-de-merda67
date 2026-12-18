import type { SolidMaterial } from '../render/materials';
import { box, convex, seeded } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Ponte de tábua no eixo norte-sul, com as duas pontas deitadas em cima das beiradas. y é a altura do apoio do sul. */
export interface Bridge extends Placement {
  kind: 'bridge';
  size: readonly [width: number, length: number];
  /** Quanto o apoio do norte é mais alto que o do sul. */
  rise?: number;
  material?: SolidMaterial;
}

/** Trecho reto em cada ponta, que fica deitado na beirada. */
const REST = 0.5;
const BOARD = 0.34;
const GAP = 0.04;
const THICK = 0.07;
const BEAM = 0.12;
/** Altura do topo da tábua acima do apoio. */
export const BRIDGE_LIFT = THICK + 0.04;

export const bridge: PieceKind<Bridge> = {
  colliders: ({ size: [w, length], rise = 0 }) =>
    rise > 0
      ? [
          box(w, BRIDGE_LIFT, REST, 0, 0, (length - REST) / 2),
          { ...box(w, rise, length - REST * 2, 0, BRIDGE_LIFT), uphill: 'north' },
          box(w, BRIDGE_LIFT, REST, 0, rise, (REST - length) / 2),
        ]
      : [box(w, BRIDGE_LIFT, length)],
  build: ({ at, size: [w, length], rise = 0, material = 'oak_planks' }) => {
    const random = seeded(at[0], at[2], length);
    const count = Math.round(length / BOARD);
    const step = length / count;
    const level = (z: number) => rise * Math.min(1, Math.max(0, (length / 2 - REST - z) / (length - REST * 2)));
    const bar = (x: number, half: number, z0: number, z1: number, low: number, high: number) =>
      convex([x - half, x + half].flatMap((px) => [z0, z1].flatMap((z) => [[px, level(z) + low, z], [px, level(z) + high, z]] as [number, number, number][])));
    const joints = [-length / 2 + 0.05, -length / 2 + REST, length / 2 - REST, length / 2 - 0.05];
    const beams = [-1, 1].flatMap((side) => joints.slice(1).map((to, i) => [joints[i], to]).map(([from, to]): Part => ({ geometry: bar(side * (w / 2 - 0.25), BEAM / 2, from, to, 0, BRIDGE_LIFT - THICK), material: 'dark_planks' })));
    const boards = Array.from({ length: count }, (_, i): Part => {
      const z = -length / 2 + i * step;
      const side = (random() - 0.5) * 0.08;
      return { geometry: bar(side, w / 2 - 0.04, z + GAP / 2, z + step - GAP / 2, BRIDGE_LIFT - THICK, BRIDGE_LIFT), material };
    });
    return [...beams, ...boards];
  },
};
