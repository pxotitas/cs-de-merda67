import type { Piece } from '../pieces';
import { block } from './build';

interface Box {
  x: readonly [from: number, to: number];
  y: readonly [from: number, to: number];
  z: readonly [from: number, to: number];
}

const TIERS = 8;
const TIER = 1.5;
const BASE = 15;
const INSET = 1.6;
export const PYRAMID_TOP = TIERS * TIER;
const SUMMIT = BASE - INSET * (TIERS - 1);

/** Câmara da tumba, e a porta de cada lado. Uma fica deslocada da outra pra ninguém atirar de ponta a ponta. */
export const TOMB = { half: 8, height: 4 * TIER, door: 5, doorWidth: 3.2, doorHeight: 2 * TIER };
/** Escada de fora, em dois lances. */
const FLIGHT = { half: 1.5, foot: 22.25, middle: 11, landing: 5 * TIER };

const hollows: readonly Box[] = [
  { x: [-TOMB.half, TOMB.half], y: [0, TOMB.height], z: [-TOMB.half, TOMB.half] },
  ...[1, -1].map((side): Box => {
    const [x, near, far] = [side * TOMB.door, side * TOMB.half, side * (BASE + 1)];
    return { x: [x - TOMB.doorWidth / 2, x + TOMB.doorWidth / 2], y: [0, TOMB.doorHeight], z: [Math.min(near, far), Math.max(near, far)] };
  }),
  ...[1, -1].flatMap((side): Box[] => {
    const span = (from: number, to: number): Box['x'] => (side > 0 ? [from, to] : [-to, -from]);
    const z = [-FLIGHT.half, FLIGHT.half] as const;
    return [
      { x: span(FLIGHT.middle, BASE + 1), y: [0, FLIGHT.landing], z },
      { x: span(SUMMIT, BASE + 1), y: [FLIGHT.landing, PYRAMID_TOP], z },
    ];
  }),
];

/** O que sobra de uma caixa depois de tirar outra. */
function carve(whole: Box, hole: Box): Box[] {
  const axes = ['y', 'z', 'x'] as const;
  if (axes.some((axis) => hole[axis][0] >= whole[axis][1] || hole[axis][1] <= whole[axis][0])) return [whole];
  const left: Box[] = [];
  let rest = whole;
  for (const axis of axes) {
    const [from, to] = rest[axis];
    const [cutFrom, cutTo] = [Math.max(from, hole[axis][0]), Math.min(to, hole[axis][1])];
    if (cutFrom > from) left.push({ ...rest, [axis]: [from, cutFrom] });
    if (cutTo < to) left.push({ ...rest, [axis]: [cutTo, to] });
    rest = { ...rest, [axis]: [cutFrom, cutTo] };
  }
  return left;
}

const solid = ({ x, y, z }: Box, i = 0): Piece =>
  block([(x[0] + x[1]) / 2, y[0], (z[0] + z[1]) / 2], [x[1] - x[0], y[1] - y[0], z[1] - z[0]], i % 2 ? 'sandstone_bricks' : 'sandstone', 0);

/** Pirâmide de degraus no meio do mapa: tumba por dentro, escada até o topo por fora. */
export const pyramid = (): Piece[] => [
  ...Array.from({ length: TIERS }, (_, i) => {
    const half = BASE - INSET * i;
    const tier: Box = { x: [-half, half], y: [i * TIER, (i + 1) * TIER], z: [-half, half] };
    return hollows.reduce((parts, hole) => parts.flatMap((part) => carve(part, hole)), [tier]).map((part) => solid(part, i));
  }).flat(),
  ...([1, -1] as const).flatMap((side): Piece[] => {
    const turn = side > 0 ? 1 : 3;
    const lower = FLIGHT.foot - FLIGHT.middle;
    const upper = FLIGHT.middle - SUMMIT;
    return [
      { kind: 'stairs', at: [side * (FLIGHT.middle + lower / 2), 0, 0], turn, size: [FLIGHT.half * 2, FLIGHT.landing, lower], material: 'sandstone_bricks' },
      { kind: 'stairs', at: [side * (SUMMIT + upper / 2), FLIGHT.landing, 0], turn, size: [FLIGHT.half * 2, PYRAMID_TOP - FLIGHT.landing, upper], material: 'sandstone_bricks' },
      // Segura o lance de cima onde os degraus da pirâmide já recuaram.
      block([side * ((TOMB.half + 0.5 + FLIGHT.middle) / 2), 0, 0], [FLIGHT.middle - TOMB.half - 0.5, FLIGHT.landing, FLIGHT.half * 2], 'sandstone', 0),
    ];
  }),
];

/** Pirâmide maciça, só pra ver de longe. */
export const farPyramid = (x: number, z: number, size: number): Piece[] =>
  Array.from({ length: 9 }, (_, i) => block([x, (i * size) / 15, z], [size * (1 - i / 9), size / 15, size * (1 - i / 9)], i % 2 ? 'sandstone_bricks' : 'sandstone', 0));
