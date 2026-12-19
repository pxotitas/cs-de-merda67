import type { Piece } from '../../pieces';
import { block, crates } from '../build';
import type { Lot } from './index';

const SHELF_HEIGHT = 2.5;
/** Estante alta, que separa os corredores. */
export const bookcase = (x: number, z: number, length: number, along: 'x' | 'z' = 'z'): Piece[] => {
  const size = (w: number, h: number, l: number) => (along === 'z' ? [w, h, l] : [l, h, w]) as [number, number, number];
  return [block([x, 0, z], size(0.9, SHELF_HEIGHT, length), 'books', 0.01), block([x, SHELF_HEIGHT, z], size(1.05, 0.12, length + 0.15), 'dark_planks', 0.01)];
};

export const aisles: Lot = (x, z) => [...[-3.6, 0, 3.6].flatMap((dx) => bookcase(x + dx, z, 7)), { kind: 'barrel', at: [x + 1.8, 0, z + 3.6] }];

export const readingRoom: Lot = (x, z) => [
  { kind: 'rug', at: [x, 0, z], size: [7, 7], cloth: 'wool_blue' },
  { kind: 'table', at: [x - 2, 0, z - 1.6], width: 2.6, stools: true },
  { kind: 'table', at: [x + 2, 0, z + 1.6], width: 2.6, stools: true },
  { kind: 'prop', model: 'sofa', at: [x, 0, z + 4.2] },
  { kind: 'lamp', at: [x + 4.2, 0, z - 4] },
  ...bookcase(x - 4.4, z + 1, 5),
];

export const nook: Lot = (x, z) => [
  ...bookcase(x - 1, z + 3.4, 6, 'x'),
  ...bookcase(x + 1.4, z - 3.2, 6, 'x'),
  ...bookcase(x - 4, z - 0.4, 4),
  { kind: 'bench', at: [x + 2.4, 0, z], turn: 1 },
  ...crates([x - 0.6, z, 1.2]),
];
