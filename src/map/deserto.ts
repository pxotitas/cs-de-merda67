import type { Piece } from '../pieces';
import { opposite } from '../pieces/transform';
import type { Placement } from '../pieces/types';
import { bothHalves, bothSpawns } from './symmetry';
import type { GameMap } from './types';

const X = 24;
const Z = 30;

const walls: Piece[] = [
  { kind: 'block', at: [0, 0, Z + 0.5], size: [2 * X + 2, 6, 1], material: 'sandstone_bricks' },
  { kind: 'block', at: [X + 0.5, 0, Z / 2], size: [1, 6, Z], material: 'sandstone_bricks' },
  { kind: 'block', at: [-X - 0.5, 0, Z / 2], size: [1, 6, Z], material: 'sandstone_bricks' },
  ...[-18, -6, 6, 18].map((x): Piece => ({ kind: 'block', at: [x, 0, Z], size: [1.2, 6.6, 0.8], material: 'sandstone', cut: 0.18 })),
  ...[6, 18].flatMap((z) =>
    [-X, X].map((x): Piece => ({ kind: 'block', at: [x, 0, z], size: [0.8, 6.6, 1.2], material: 'sandstone', cut: 0.18 })),
  ),
  // Muro que separa o spawn, com três saídas.
  { kind: 'block', at: [-20.5, 0, 20], size: [7, 4.6, 1], material: 'sandstone' },
  { kind: 'opening', at: [-15, 0, 20], size: [4, 4.6, 1.2], hole: { width: 2.8, height: 3, round: true }, material: 'sandstone_bricks' },
  { kind: 'block', at: [-6.25, 0, 20], size: [13.5, 4.6, 1], material: 'sandstone' },
  { kind: 'opening', at: [3, 0, 20], size: [5, 5.2, 1.4], hole: { width: 3.4, height: 3.6, round: true }, material: 'sandstone_bricks' },
  { kind: 'block', at: [10.25, 0, 20], size: [9.5, 4.6, 1], material: 'sandstone' },
  { kind: 'opening', at: [17, 0, 20], size: [4, 4.6, 1.2], hole: { width: 2.6, height: 2.8 }, material: 'sandstone_bricks', trim: 'dark_planks' },
  { kind: 'block', at: [21.5, 0, 20], size: [5, 4.6, 1], material: 'sandstone' },
];

const spawnArea: Piece[] = [
  { kind: 'picture', at: [-4.2, 0.3, 20.6], turn: 2, size: [3.6, 3.3], image: 'baldi', frame: 0.18 },
  { kind: 'palm', at: [-10, 0, 27] },
  { kind: 'palm', at: [11, 0, 26.5], height: 5.8 },
  { kind: 'stall', at: [10.5, 0, 22.4], turn: 2, width: 3.5, cloth: 'wool_blue' },
  { kind: 'cart', at: [-13, 0, 23.6], turn: 3, load: 'burlap' },
  { kind: 'crate', at: [20.5, 0, 28.2], size: 1.4 },
  { kind: 'crate', at: [22, 0, 27.6] },
  { kind: 'crate', at: [20.6, 1.4, 28.2] },
  { kind: 'hay', at: [-21.4, 0, 27.6], turn: 3 },
  { kind: 'pot', at: [8, 0, 29.2] },
  { kind: 'pot', at: [7.1, 0, 29.3], size: 0.8 },
  { kind: 'lamp', at: [0.2, 0, 21.3] },
];

/** Galpão da direita: prateleiras, caixas empilhadas e um esconderijo no fundo. */
const warehouse: Piece[] = [
  { kind: 'block', at: [16, 0, 10.5], size: [12, 0.08, 12.6], material: 'sandstone_bricks' },
  { kind: 'opening', at: [10, 0, 10.5], turn: 1, size: [13, 4.8, 0.6], hole: { width: 2.6, height: 3, round: true }, material: 'plaster' },
  { kind: 'opening', at: [16.3, 0, 16.7], size: [12, 4.8, 0.6], hole: { width: 2.4, height: 2.8 }, material: 'plaster', trim: 'dark_planks' },
  { kind: 'opening', at: [14, 0, 4.3], size: [7.4, 4.8, 0.6], hole: { width: 2.2, height: 1.4, sill: 1 }, material: 'plaster', trim: 'dark_planks' },
  { kind: 'opening', at: [20, 0, 4.3], size: [4.6, 4.8, 0.6], hole: { width: 2.2, height: 2.8 }, material: 'plaster', trim: 'dark_planks' },
  { kind: 'block', at: [22.6, 0, 10.5], size: [0.6, 4.8, 12.8], material: 'plaster' },
  { kind: 'block', at: [13, 4.8, 10.5], size: [6.8, 0.35, 13.4], material: 'dark_planks' },
  { kind: 'block', at: [21.4, 4.8, 10.5], size: [3.4, 0.35, 13.4], material: 'dark_planks' },
  ...[6.5, 10.5, 14.5].map((z): Piece => ({ kind: 'block', at: [18, 4.82, z], size: [3.8, 0.25, 0.4], material: 'oak_planks' })),
  { kind: 'shelf', at: [22, 0.08, 9], turn: 3, width: 2.4 },
  { kind: 'shelf', at: [22, 0.08, 12], turn: 3, width: 2.4 },
  { kind: 'crate', at: [12, 0.08, 14.8], size: 1.5 },
  { kind: 'crate', at: [13.6, 0.08, 15], size: 1.1 },
  { kind: 'crate', at: [12, 1.58, 14.9], size: 0.9 },
  { kind: 'crate', at: [17.4, 0.08, 10.2], size: 1.6 },
  { kind: 'crate', at: [18.9, 0.08, 10.4], size: 1.1 },
  { kind: 'barrel', at: [17.2, 0.08, 8.7] },
  { kind: 'table', at: [13, 0.08, 6], stools: true },
  { kind: 'wardrobe', at: [21.3, 0.08, 15.6], cloth: 'burlap' },
  { kind: 'rug', at: [13.2, 0.08, 10.5], size: [3.2, 2.2], cloth: 'wool_blue' },
];

/** Casario da esquerda, com um túnel que liga o corredor ao meio. */
const houses: Piece[] = [
  { kind: 'opening', at: [-8, 0, 11], turn: 1, size: [10, 5, 6], hole: { width: 2.6, height: 2.9, round: true }, material: 'sandstone_bricks' },
  { kind: 'block', at: [-8, 4.98, 11], size: [6.4, 0.4, 10.4], material: 'sandstone' },
  { kind: 'block', at: [-8, 5.3, 13.5], size: [3.4, 2.4, 3.6], material: 'plaster', cut: 0.12 },
  { kind: 'block', at: [-8, 7.65, 13.5], size: [3.8, 0.25, 4], material: 'clay' },
  { kind: 'pot', at: [-5.9, 0, 12.8], size: 0.8 },
  { kind: 'lamp', at: [-4.4, 0, 5.4] },
];

const platform: Piece[] = [
  { kind: 'block', at: [-19.5, 0, 6], size: [9, 1.5, 8], material: 'sandstone_bricks' },
  { kind: 'stairs', at: [-20, 0, 11.6], size: [3.6, 1.5, 3.2], material: 'sandstone' },
  { kind: 'stairs', at: [-13.4, 0, 5], turn: 1, size: [2.6, 1.5, 3.2], material: 'oak_planks', smooth: true },
  { kind: 'crate', at: [-21.6, 1.5, 3.4], size: 1.4 },
  { kind: 'crate', at: [-20.1, 1.5, 3.2], size: 1 },
  { kind: 'sandbags', at: [-16.2, 1.5, 2.5], length: 2.5 },
  { kind: 'barrel', at: [-23, 1.5, 8.9] },
  { kind: 'palm', at: [-21.5, 0, 16.6], height: 5.4 },
  { kind: 'hay', at: [-17.2, 0, 17.6], turn: 3 },
  { kind: 'pot', at: [-12.2, 0, 14.6] },
  { kind: 'pot', at: [-12.4, 0, 15.6], size: 1.2 },
];

const middle: Piece[] = [
  { kind: 'floor', at: [3, 0, 10], size: [4.6, 20], material: 'sandstone_bricks' },
  { kind: 'crate', at: [6.6, 0, 14.6], size: 1.4 },
  { kind: 'crate', at: [8, 0, 14.4], size: 1 },
  { kind: 'crate', at: [6.7, 1.4, 14.6], size: 1 },
  { kind: 'crate', at: [0.2, 0, 8.4], size: 1.4 },
  { kind: 'crate', at: [0.1, 0, 9.8], size: 1 },
  { kind: 'sandbags', at: [4.4, 0, 6.6], length: 2.5 },
  { kind: 'cart', at: [-2.6, 0, 15.8], turn: 2, load: 'wool_red' },
  { kind: 'well', at: [8, 0, 5], stone: 'sandstone' },
  { kind: 'palm', at: [0.4, 0, 17.4], height: 5 },
  { kind: 'rock', at: [-3.6, 0, 3.6], size: [1.8, 1.1, 1.5] },
  { kind: 'barrel', at: [9.1, 0, 17.6] },
  // Divisa entre os lados, com vão no meio e nas pontas.
  { kind: 'block', at: [7, 0, 0], size: [5, 1.25, 0.9], material: 'sandstone_bricks', cut: 0.14 },
  { kind: 'block', at: [15, 0, 0], size: [5, 4.4, 1], material: 'sandstone' },
  { kind: 'block', at: [22.4, 0, 0], size: [3.2, 4.4, 1], material: 'sandstone' },
];

const center: Piece[] = [
  { kind: 'opening', at: [0, 0, 0], size: [9, 5, 1.4], hole: { width: 4, height: 3.8, round: true }, material: 'sandstone_bricks' },
  { kind: 'block', at: [0, 5, 0], size: [9.4, 0.3, 1.8], material: 'sandstone' },
];

const scenery: Piece[] = [
  ...Array.from({ length: 14 }, (_, i): Piece => {
    const angle = (i / 14) * Math.PI * 2 + 0.2;
    const h = 5 + ((i * 7) % 5) * 1.6;
    return {
      kind: 'block',
      at: [Math.cos(angle) * 44, 0, Math.sin(angle) * 50],
      size: [9 + ((i * 3) % 4) * 2, h, 9],
      material: i % 3 ? 'sandstone' : 'plaster',
      cut: 0.3,
    };
  }),
  ...Array.from({ length: 12 }, (_, i): Piece => {
    const angle = (i / 12) * Math.PI * 2;
    return { kind: 'palm', at: [Math.cos(angle) * 33, 0, Math.sin(angle) * 38], height: 8 + (i % 3) * 1.5 };
  }),
];

const posters: Placement[] = [
  { at: [23.96, 1.5, 23], turn: 1 },
  { at: [-23.96, 1.5, 22], turn: 3 },
  { at: [-23.96, 2.6, 4.4], turn: 3 },
  { at: [-10, 1.4, 19.46] },
  { at: [10.34, 1.4, 6.6], turn: 3 },
  { at: [9.66, 1.4, 14], turn: 1 },
  { at: [-4.96, 1.4, 14], turn: 3 },
  { at: [22.26, 2.6, 6.2], turn: 1 },
  { at: [15, 1.4, 0.54], turn: 2 },
  { at: [9, 1.4, 29.96] },
];

export const deserto: GameMap = {
  id: 'deserto',
  name: 'deserto',
  about: 'três caminhos, galpão e corredor. o clássico.',
  halfSize: [X, Z],
  pieces: [...bothHalves([...walls, ...spawnArea, ...warehouse, ...houses, ...platform, ...middle]), ...center],
  scenery,
  posterSpots: [...posters, ...posters.map(opposite)],
  spawns: bothSpawns([0, -2, 2, -4, 4].map((x) => [x, 0.1, 26.5] as const)),
  ground: 'sand',
  voidY: -10,
  atmosphere: {
    horizon: '#eadfbf',
    zenith: '#7fa9c9',
    sun: '#ffdf9e',
    sunPower: 2.7,
    ambient: '#e8e2d0',
    bounce: '#b08a55',
    fog: [40, 140],
  },
};
