import type { Color } from '../render/palette';
import { box, chamferBox, lathe } from './geometry';
import { painted } from './kit';
import type { Part, PieceKind, Placement } from './types';

/** Vagão de metrô. Dá pra passar por dentro: as portas ficam dos dois lados. */
export interface Train extends Placement {
  kind: 'train';
  length?: number;
}

const DOOR = 1.7;

/** Trechos de parede entre as duas portas de cada lado. */
function walls(length: number): [from: number, to: number][] {
  const half = length / 2;
  const door = length / 4;
  return [[-half, -door - DOOR / 2], [-door + DOOR / 2, door - DOOR / 2], [door + DOOR / 2, half]];
}

const slab = (color: Color, w: number, h: number, d: number, x: number, y: number, z: number, cut = 0.02): Part => ({
  geometry: painted(chamferBox(w, h, d, cut, x, y, z), color),
  material: 'palette',
});

function roofAndFloor(length: number): Part[] {
  return [
    slab('grafite', 2.9, 0.3, length, 0, 0, 0, 0.04),
    slab('cinza', 2.9, 0.35, length, 0, 2.75, 0, 0.16),
    slab('ferro', 2.5, 0.14, length - 0.4, 0, 3.06, 0, 0.1),
    ...[-0.28, 0.28].map((z) => slab('grafite', 1.3, 0.2, 1.4, 0, 3.18, z * length, 0.08)),
    ...[-0.62, 0.62].map((x) => slab('branco', 0.16, 0.03, length - 1, x, 2.73, 0, 0.01)),
    ...[-0.9, 0.9].map((x) => slab('amarelo', 0.05, 0.05, length - 1.2, x, 2.65, 0, 0.01)),
  ];
}

/** Lataria com faixa, janela com moldura e batente amarelo em cada porta. */
function sides(length: number): Part[] {
  return [-1, 1].flatMap((side) => walls(length).flatMap(([from, to]): Part[] => {
    const [x, middle, long] = [side * 1.36, (from + to) / 2, to - from];
    return [
      slab('branco', 0.16, 0.95, long, x, 0.3, middle),
      slab('tinta azul', 0.18, 0.2, long, x, 0.72, middle),
      slab('amarelo', 0.185, 0.05, long, x, 0.94, middle, 0.01),
      slab('tela', 0.07, 0.9, long - 0.3, x, 1.27, middle, 0.01),
      slab('branco', 0.16, 0.56, long, x, 2.2, middle),
      ...[from + 0.09, middle, to - 0.09].map((z) => slab('branco', 0.17, 0.98, 0.18, x, 1.24, z)),
      ...[from, to].filter((z) => Math.abs(z) < length / 2 - 0.1).map((z) => slab('amarelo', 0.185, 2.45, 0.07, x, 0.3, z + (z === from ? 0.04 : -0.04), 0.01)),
    ];
  }));
}

/** Cara do trem nas duas pontas: para-brisa, faróis e para-choque. */
function ends(length: number): Part[] {
  return [-1, 1].flatMap((end): Part[] => {
    const at = (depth: number) => end * (length / 2 - 0.09 + depth);
    const light = (color: Color, x: number) => ({
      geometry: painted(lathe([[0.13, -0.04], [0.11, 0.04]], 8).rotateX((end * Math.PI) / 2).translate(x, 0.95, at(0.1)), color),
      material: 'palette' as const,
    });
    return [
      slab('tinta azul', 2.93, 2.5, 0.16, 0, 0.3, at(0), 0.04),
      slab('branco', 2.6, 0.2, 0.18, 0, 1.22, at(0)),
      slab('preto', 2.2, 0.95, 0.2, 0, 1.5, at(0), 0.03),
      slab('tela', 0.98, 0.8, 0.22, -0.54, 1.57, at(0), 0.03),
      slab('tela', 0.98, 0.8, 0.22, 0.54, 1.57, at(0), 0.03),
      slab('amarelo', 1, 0.18, 0.22, 0, 2.52, at(0)),
      light('branco', -1.05),
      light('vermelho', 1.05),
      slab('grafite', 2.5, 0.22, 0.24, 0, 0.36, at(0), 0.05),
    ];
  });
}

/** Bancos só no fundo, pra não tampar as portas. */
function seats(length: number): Part[] {
  return [-1, 1].flatMap((end) => [-1, 1].flatMap((side): Part[] => {
    const z = end * (length / 2 - 0.75);
    return [slab('vermelho', 0.42, 0.14, 1, side * 1.05, 0.62, z, 0.05), slab('grafite', 0.3, 0.32, 0.9, side * 1.08, 0.3, z), slab('vermelho', 0.08, 0.5, 1, side * 1.22, 0.78, z, 0.03)];
  }));
}

export const train: PieceKind<Train> = {
  colliders: ({ length = 11 }) => [
    box(2.9, 0.3, length),
    box(2.9, 0.63, length, 0, 2.75),
    ...[-1.36, 1.36].flatMap((x) => walls(length).map(([from, to]) => box(0.18, 2.5, to - from, x, 0.3, (from + to) / 2))),
    ...[-1, 1].map((end) => box(2.9, 2.5, 0.24, 0, 0.3, end * (length / 2 - 0.09))),
    ...[-1, 1].flatMap((end) => [-1, 1].map((side) => box(0.46, 1, 1, side * 1.05, 0.3, end * (length / 2 - 0.75)))),
  ],
  build: ({ length = 11 }) => [...roofAndFloor(length), ...sides(length), ...ends(length), ...seats(length)],
};
