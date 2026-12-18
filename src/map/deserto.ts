import type { Piece } from '../pieces';
import { opposite } from '../pieces/transform';
import { BAR_TABLE_TOP } from '../pieces/barTable';
import type { Placement } from '../pieces/types';
import { house, shift, twoStoryHouse, UPPER_FLOOR } from './buildings';
import { bothHalves, bothSnacks, bothSpawns } from './symmetry';
import type { GameMap } from './types';

const X = 36;
const Z = 46;
const BASE = 0.06;

const walls: Piece[] = [
  { kind: 'block', at: [0, 0, Z + 0.5], size: [2 * X + 2, 6, 1], material: 'sandstone_bricks' },
  { kind: 'block', at: [X + 0.5, 0, Z / 2], size: [1, 6, Z], material: 'sandstone_bricks' },
  { kind: 'block', at: [-X - 0.5, 0, Z / 2], size: [1, 6, Z], material: 'sandstone_bricks' },
  ...[-30, -18, -6, 6, 18, 30].map((x): Piece => ({ kind: 'block', at: [x, 0, Z], size: [1.2, 6.6, 0.8], material: 'sandstone', cut: 0.18 })),
  ...[7, 18, 30, 41].flatMap((z) =>
    [-X, X].map((x): Piece => ({ kind: 'block', at: [x, 0, z], size: [0.8, 6.6, 1.2], material: 'sandstone', cut: 0.18 })),
  ),
];

/** Muro com cinco saídas. Separa o miolo, o bazar e o spawn. */
function divider(z: number): Piece[] {
  return [
    { kind: 'opening', at: [-15, 0, z], size: [4, 4.6, 1.2], hole: { width: 2.8, height: 3, round: true }, material: 'sandstone_bricks' },
    { kind: 'block', at: [-6.25, 0, z], size: [13.5, 4.6, 1], material: 'sandstone' },
    { kind: 'opening', at: [3, 0, z], size: [5, 5.2, 1.4], hole: { width: 3.4, height: 3.6, round: true }, material: 'sandstone_bricks' },
    { kind: 'block', at: [10.25, 0, z], size: [9.5, 4.6, 1], material: 'sandstone' },
    { kind: 'opening', at: [17, 0, z], size: [4, 4.6, 1.2], hole: { width: 2.6, height: 2.8 }, material: 'sandstone_bricks', trim: 'dark_planks' },
    { kind: 'block', at: [23.5, 0, z], size: [9, 4.6, 1], material: 'sandstone' },
    { kind: 'block', at: [-22.5, 0, z], size: [11, 4.6, 1], material: 'sandstone' },
    ...[30, -30].flatMap((x): Piece[] => [
      { kind: 'opening', at: [x, 0, z], size: [4, 4.2, 1.2], hole: { width: 2.6, height: 2.9, round: true }, material: 'sandstone_bricks' },
      { kind: 'block', at: [x + Math.sign(x) * 4, 0, z], size: [4, 4.6, 1], material: 'sandstone' },
    ]),
  ];
}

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
  { kind: 'block', at: [26, 0, 0], size: [2.4, 1.2, 0.9], material: 'sandstone_bricks', cut: 0.14 },
  { kind: 'opening', at: [31, 0, 0], size: [6, 4.4, 1], hole: { width: 3.4, height: 3.2, round: true }, material: 'sandstone_bricks' },
];

/** Pátio industrial, no leste: contêineres e tanques. */
const yard: Piece[] = [
  { kind: 'floor', at: [30, 0, 10], size: [9, 16], material: 'dirt' },
  { kind: 'container', at: [33.8, 0, 7], paint: 'wool_blue' },
  { kind: 'container', at: [26.4, 0, 13.4], turn: 2, paint: 'wool_red' },
  { kind: 'container', at: [33.4, 2.5, 8.6], turn: 1, length: 4, paint: 'metal' },
  { kind: 'tank', at: [33, 0, 15.4] },
  { kind: 'tank', at: [26.2, 0, 6], radius: 1.4, height: 3 },
  { kind: 'crate', at: [30.8, 0, 5], size: 1.4 },
  { kind: 'crate', at: [32, 0, 11.4], size: 1.2 },
  { kind: 'crate', at: [29.4, 0, 16.8], size: 1.2 },
  { kind: 'crate', at: [30.5, 0, 17.2] },
  { kind: 'barrel', at: [28.6, 0, 9] },
  { kind: 'barrel', at: [29.4, 0, 9.4] },
  { kind: 'lamp', at: [28.2, 0, 2.6] },
];

/** Ruínas de um templo, no oeste. */
const ruins: Piece[] = [
  { kind: 'floor', at: [-30.4, 0, 10], size: [9.5, 13], material: 'sandstone_bricks' },
  ...[4.6, 8.2, 11.8, 15.4].flatMap((z, i) =>
    [-33.4, -27.4].map((x, side): Piece => ({
      kind: 'column',
      at: [x, 0, z],
      height: (i + side) % 3 === 1 ? 2 : 4.4,
      broken: (i + side) % 3 === 1,
      material: 'sandstone',
    })),
  ),
  { kind: 'block', at: [-30.4, 0, 17.4], size: [5, 0.45, 2], material: 'sandstone' },
  { kind: 'pot', at: [-31.8, 0.45, 17.4], size: 1.1 },
  { kind: 'pot', at: [-29, 0.45, 17.4], size: 0.9 },
  { kind: 'block', at: [-30.6, 0, 9.6], size: [2.2, 0.9, 1.2], material: 'sandstone', cut: 0.14 },
  { kind: 'rock', at: [-34.2, 0, 2.4], size: [2, 1.3, 1.8] },
  { kind: 'rock', at: [-25.6, 0, 13.4], size: [1.4, 0.9, 1.2] },
  { kind: 'palm', at: [-25.8, 0, 17.4], height: 5.6 },
  { kind: 'palm', at: [-34.6, 0, 18], height: 4.8 },
];

/** Bazar coberto por panos, entre os dois muros. */
const bazaar: Piece[] = [
  { kind: 'floor', at: [3, 0, 28], size: [5, 17], material: 'sandstone_bricks' },
  ...[23.4, 28, 32.6].map((z, i): Piece => ({
    kind: 'awning',
    at: [3, 4.1, z],
    size: [8.4, 2.6],
    cloth: i % 2 ? 'wool_red' : 'wool_blue',
  })),
  { kind: 'stall', at: [0, 0, 25], turn: 3, width: 3, cloth: 'burlap' },
  { kind: 'stall', at: [6, 0, 30.4], turn: 1, width: 3, cloth: 'burlap' },
  { kind: 'pot', at: [6.6, 0, 24] },
  { kind: 'pot', at: [6.4, 0, 25], size: 0.8 },
  { kind: 'crate', at: [0, 0, 31.6], size: 1.3 },
  { kind: 'crate', at: [0.1, 1.3, 31.6], size: 0.9 },
  ...twoStoryHouse({
    at: [-6.4, 28],
    size: [9, 10],
    wall: 'sandstone_bricks',
    trim: 'dark_planks',
    floor: 'oak_planks',
    north: 'door',
    south: 'window',
    east: 'door',
    roof: 'flat',
  }),
  { kind: 'rug', at: [-4.6, BASE, 28], size: [3, 2.2], cloth: 'wool_red' },
  { kind: 'table', at: [-4.4, BASE, 31], stools: true },
  { kind: 'shelf', at: [-8.4, BASE, 23.7] },
  { kind: 'wardrobe', at: [-3.4, UPPER_FLOOR, 32], cloth: 'burlap' },
  { kind: 'bed', at: [-3.2, UPPER_FLOOR, 25], cloth: 'wool_blue' },
  { kind: 'crate', at: [-6.4, UPPER_FLOOR, 24.4], size: 1.1 },
  // Casa baixa com escada pro telhado.
  ...house({
    at: [13.6, 28],
    size: [8.4, 9],
    wall: 'plaster',
    floor: 'sandstone_bricks',
    west: 'door',
    north: 'window',
    south: 'door',
    roof: 'flat',
    open: ['east'],
  }),
  { kind: 'stairs', at: [18.7, 0, 28.6], size: [1.6, 3.7, 5.6], material: 'sandstone' },
  { kind: 'block', at: [18.7, 0, 25.1], size: [1.6, 3.7, 1.5], material: 'sandstone' },
  { kind: 'sandbags', at: [12, 3.7, 25.6], length: 2.5 },
  { kind: 'crate', at: [16, 3.7, 30.6], size: 1.1 },
  { kind: 'hay', at: [15.6, BASE, 25.6], turn: 1 },
  { kind: 'table', at: [12, BASE, 30], width: 1.8, stools: true },
  { kind: 'waterTank', at: [11, 3.7, 30.8] },
  { kind: 'dish', at: [16.2, 3.7, 25] },
  // Pátio das palmeiras e acampamento.
  { kind: 'barTable', at: [22.4, 0, 28.6] },
  { kind: 'chair', at: [22.4, 0, 29.55] },
  { kind: 'chair', at: [21.45, 0, 28.6], turn: 3 },
  { kind: 'payphone', at: [7.6, 0, 34.6] },
  { kind: 'pole', at: [21.4, 0, 34.4], wires: 13 },
  { kind: 'pole', at: [21.4, 0, 21.4] },
  { kind: 'well', at: [27, 0, 28], stone: 'sandstone' },
  { kind: 'palm', at: [23.6, 0, 24], height: 5.6 },
  { kind: 'palm', at: [31.4, 0, 32.6], height: 5 },
  { kind: 'palm', at: [32, 0, 23.6], height: 6 },
  { kind: 'block', at: [24.4, 0, 32.4], size: [4.5, 1.2, 0.7], material: 'sandstone', cut: 0.14 },
  { kind: 'block', at: [32.4, 0, 28], size: [0.7, 1.2, 4], material: 'sandstone', cut: 0.14 },
  { kind: 'cart', at: [-20, 0, 24], turn: 1, load: 'wool_blue' },
  { kind: 'stall', at: [-27, 0, 24.4], turn: 2, width: 4, cloth: 'wool_red' },
  { kind: 'stall', at: [-27, 0, 32], width: 4, cloth: 'wool_blue' },
  { kind: 'hay', at: [-33.4, 0, 28], turn: 3 },
  { kind: 'rock', at: [-21.4, 0, 30.6], size: [2.2, 1.4, 1.8] },
  { kind: 'crate', at: [-14.6, 0, 29], size: 1.4 },
  { kind: 'crate', at: [-14.8, 0, 27.6] },
  { kind: 'palm', at: [-17, 0, 33.4], height: 5.2 },
  { kind: 'lamp', at: [-13.4, 0, 22.6] },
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
      at: [Math.cos(angle) * 60, 0, Math.sin(angle) * 72],
      size: [9 + ((i * 3) % 4) * 2, h, 9],
      material: i % 3 ? 'sandstone' : 'plaster',
      cut: 0.3,
    };
  }),
  ...Array.from({ length: 12 }, (_, i): Piece => {
    const angle = (i / 12) * Math.PI * 2;
    return { kind: 'palm', at: [Math.cos(angle) * 46, 0, Math.sin(angle) * 58], height: 8 + (i % 3) * 1.5 };
  }),
  ...Array.from({ length: 10 }, (_, i): Piece => {
    const angle = (i / 10) * Math.PI * 2 + 0.4;
    return {
      kind: 'hill',
      at: [Math.cos(angle) * 98, 0, Math.sin(angle) * 108],
      size: [60, 11 + ((i * 5) % 4) * 4, 46],
      layers: ['sandstone', 'sandstone', 'sand'],
    };
  }),
];

const posters: Placement[] = [
  { at: [35.96, 1.5, 22.4], turn: 1 },
  { at: [35.96, 1.5, 38], turn: 1 },
  { at: [-35.96, 1.5, 22.4], turn: 3 },
  { at: [-35.96, 1.5, 4.4], turn: 3 },
  { at: [-10, 1.4, 19.46] },
  { at: [10.34, 1.4, 6.6], turn: 3 },
  { at: [9.66, 1.4, 14], turn: 1 },
  { at: [-4.96, 1.4, 14], turn: 3 },
  { at: [22.26, 2.6, 6.2], turn: 1 },
  { at: [15, 1.4, 0.54], turn: 2 },
  { at: [9, 1.4, 45.96] },
  { at: [-1.86, 1.4, 31.6], turn: 3 },
  { at: [9.36, 1.4, 24.8], turn: 1 },
  { at: [-9, 1.4, 35.46] },
];

const snacks = bothSnacks([
  { kind: 'coxinha', at: [22.4, BAR_TABLE_TOP, 28.6] },
  { kind: 'guarana', at: [15, BASE, 12] },
  { kind: 'guarana', at: [-30.4, 0, 12] },
]);

export const deserto: GameMap = {
  id: 'deserto',
  name: 'deserto',
  about: 'bazar, ruínas, galpão e pátio de contêineres.',
  halfSize: [X, Z],
  pieces: [
    ...bothHalves([
      ...walls,
      ...divider(20),
      ...divider(36),
      ...shift(spawnArea, 0, 16),
      ...warehouse,
      ...houses,
      ...platform,
      ...middle,
      ...yard,
      ...ruins,
      ...bazaar,
    ]),
    ...center,
  ],
  scenery,
  posterSpots: [...posters, ...posters.map(opposite)],
  snacks,
  spawns: bothSpawns([0, -2, 2, -4, 4].map((x) => [x, 0.1, 42.5] as const)),
  ground: 'sand',
  voidY: -10,
  atmosphere: {
    horizon: '#eadfbf',
    zenith: '#7fa9c9',
    sun: '#ffdf9e',
    sunPower: 2.7,
    ambient: '#e8e2d0',
    bounce: '#b08a55',
    fog: [60, 170],
  },
};
