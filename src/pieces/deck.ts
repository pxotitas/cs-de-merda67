import { box } from './geometry';
import { brick } from './masonry';
import type { Part, PieceKind, Placement, Size } from './types';

/** Píer de madeira: tábuas em cima, estacas em volta e o vão fechado por dentro. */
export interface Deck extends Placement {
  kind: 'deck';
  size: Size;
}

const BOARD = 0.5;
const GAP = 0.035;
const TOP = 0.12;
const POST = 0.3;
const SPACING = 2.2;

export const deck: PieceKind<Deck> = {
  colliders: ({ size: [w, h, d] }) => [box(w, h, d)],
  build: ({ size: [w, h, d] }) => {
    const boards = Math.round(w / BOARD);
    const step = w / boards;
    const posts = (length: number) => {
      const count = Math.max(1, Math.round((length - POST) / SPACING));
      return Array.from({ length: count + 1 }, (_, i) => -(length - POST) / 2 + ((length - POST) * i) / count);
    };
    return [
      brick('dark_planks', w - 0.36, h - TOP, d - 0.36),
      ...Array.from({ length: boards }, (_, i): Part => brick('oak_planks', step - GAP, TOP, d, -w / 2 + step * (i + 0.5), h - TOP)),
      ...[-1, 1].flatMap((side) => [
        brick('dark_planks', w - 0.1, 0.22, 0.12, 0, h - TOP - 0.22, side * (d / 2 - 0.1)),
        ...posts(w).map((x) => brick('oak_log_side', POST, h - TOP, POST, x, 0, side * (d / 2 - POST / 2 - 0.02))),
      ]),
      ...[-1, 1].map((side) => brick('dark_planks', 0.12, 0.22, d - 0.3, side * (w / 2 - 0.1), h - TOP - 0.22)),
    ];
  },
};
