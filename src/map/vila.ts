import type { Piece } from '../pieces';
import { opposite } from '../pieces/transform';
import type { Placement } from '../pieces/types';
import { BAR_TABLE_TOP } from '../pieces/barTable';
import { house as buildHouse, shift, twoStoryHouse, UPPER_FLOOR } from './buildings';
import { bothHalves, bothSnacks, bothSpawns } from './symmetry';
import type { GameMap } from './types';

const X = 30;
const Z = 42;
const WALL = 4.5;
/** Altura do piso dentro das casas. */
const BASE = 0.06;

/** Metade azul (z > 0). A vermelha é esta mesma girada 180°, então o mapa é sempre justo. */
const walls: Piece[] = [
  { kind: 'block', at: [0, 0, Z + 0.5], size: [2 * X + 2, WALL, 1], material: 'stone_bricks' },
  ...[X + 0.5, -X - 0.5].flatMap((x): Piece[] => [
    { kind: 'block', at: [x, 0, Z / 2], size: [1, WALL, Z], material: 'stone_bricks' },
    { kind: 'tower', at: [x, 0, Z + 0.5], height: 6 },
    ...Array.from({ length: 14 }, (_, i): Piece => ({
      kind: 'block',
      at: [x, WALL - 0.05, 1.5 + i * 3],
      size: [1.15, 0.75, 1.5],
      material: 'stone',
    })),
  ]),
  ...Array.from({ length: 18 }, (_, i): Piece => ({
    kind: 'block',
    at: [-25.5 + i * 3, WALL - 0.05, Z + 0.5],
    size: [1.5, 0.75, 1.15],
    material: 'stone',
  })),
  ...[6, 14, 24, 37].flatMap((z) =>
    [X - 0.1, -X + 0.1].map((x): Piece => ({
      kind: 'block',
      at: [x, 0, z],
      size: [0.6, 3.4, 1],
      material: 'stone_bricks_mossy',
      cut: 0.15,
    })),
  ),
];

/** Muralha interna com cinco passagens. Separa os bairros e o spawn. */
function gate(z: number): Piece[] {
  return [
    { kind: 'opening', at: [0, 0, z], size: [5, 4.4, 1.2], hole: { width: 3, height: 3.2, round: true }, material: 'stone_bricks' },
    { kind: 'roof', at: [0, 4.4, z], size: [1.8, 0.9, 5.4], turn: 1, material: 'roof_tiles', gable: 'stone_bricks' },
    ...[14, -14, 25, -25].map((x): Piece => ({
      kind: 'opening',
      at: [x, 0, z],
      size: [4, 3.8, 1],
      hole: { width: 2.4, height: 2.8, round: true },
      material: 'stone_bricks_mossy',
    })),
    ...[7.25, -7.25].map((x): Piece => ({ kind: 'block', at: [x, 0, z], size: [9.5, 3.4, 0.9], material: 'stone_bricks' })),
    ...[19.5, -19.5].map((x): Piece => ({ kind: 'block', at: [x, 0, z], size: [7, 3.4, 0.9], material: 'stone_bricks' })),
    ...[28.5, -28.5].map((x): Piece => ({ kind: 'block', at: [x, 0, z], size: [3, 3.4, 0.9], material: 'stone_bricks' })),
  ];
}

const spawnArea: Piece[] = [
  { kind: 'floor', at: [0, 0, 23.5], size: [13, 7.5], material: 'cobblestone' },
  { kind: 'lamp', at: [2.7, 0, 21.4] },
  { kind: 'lamp', at: [-2.7, 0, 21.4] },
  { kind: 'tree', at: [-11, 0, 25], height: 5.5 },
  { kind: 'tree', at: [12, 0, 25.5], height: 4.8 },
  { kind: 'crate', at: [8.6, 0, 26.6], size: 1.2 },
  { kind: 'crate', at: [9.9, 0, 26.8] },
  { kind: 'barrel', at: [-8, 0, 27.2] },
  { kind: 'picture', at: [6.4, 0.2, 20.55], turn: 2, size: [3, 2.8], image: 'baldi', frame: 0.18 },
  { kind: 'table', at: [-9.2, 0, 22.6], stools: true },
  { kind: 'cart', at: [16.8, 0, 25.4], turn: 1, load: 'hay' },
  { kind: 'hedge', at: [-17.6, 0, 24.5], turn: 1, length: 5 },
  { kind: 'bush', at: [-17, 0, 27], size: 1.2 },
  { kind: 'bush', at: [16.5, 0, 22.5] },
  { kind: 'plants', at: [-13, 0, 24], area: [9, 6], count: 14, material: 'grass' },
  { kind: 'plants', at: [14, 0, 25], area: [6, 4], count: 8, material: 'golden_poppy' },
];

const cottage: Piece[] = [
  { kind: 'block', at: [11.5, 0, 11.5], size: [6.7, 0.06, 6.7], material: 'oak_planks' },
  { kind: 'opening', at: [8.2, 0, 11.5], turn: 1, size: [6.8, 3.4, 0.4], hole: { width: 1.6, height: 2.4 }, material: 'plaster', trim: 'dark_planks' },
  { kind: 'opening', at: [14.8, 0, 11.5], turn: 1, size: [6.8, 3.4, 0.4], hole: { width: 2, height: 1.3, sill: 1.05 }, material: 'plaster', trim: 'dark_planks' },
  { kind: 'opening', at: [11.5, 0, 8.2], size: [6.2, 3.4, 0.4], hole: { width: 1.6, height: 2.4 }, material: 'plaster', trim: 'dark_planks' },
  { kind: 'opening', at: [11.5, 0, 14.8], size: [6.2, 3.4, 0.4], hole: { width: 2, height: 1.3, sill: 1.05 }, material: 'plaster', trim: 'dark_planks' },
  ...[8.2, 14.8].flatMap((x) =>
    [8.2, 14.8].map((z): Piece => ({ kind: 'block', at: [x, 0, z], size: [0.55, 3.45, 0.55], material: 'dark_planks' })),
  ),
  { kind: 'roof', at: [11.5, 3.4, 11.5], size: [8.4, 2.7, 8.2], material: 'roof_tiles', gable: 'plaster' },
  { kind: 'block', at: [13.4, 4, 13.2], size: [0.8, 2.5, 0.8], material: 'cobblestone' },
  { kind: 'block', at: [13.4, 6.45, 13.2], size: [1, 0.2, 1], material: 'stone' },
  { kind: 'rug', at: [11, 0.06, 11.4], size: [2.8, 2.2], cloth: 'wool_blue' },
  { kind: 'bed', at: [13.9, 0.06, 9.7], cloth: 'wool_blue' },
  { kind: 'shelf', at: [9.45, 0.06, 8.65] },
  { kind: 'wardrobe', at: [9.3, 0.06, 14], cloth: 'wool_blue' },
  { kind: 'table', at: [13, 0.06, 13], width: 1.7, stools: true },
];

const terrace: Piece[] = [
  { kind: 'block', at: [-17.75, 0, 10], size: [0.5, 1.9, 8], material: 'cobblestone_mossy', cut: 0.02 },
  { kind: 'block', at: [-13, 0, 10], size: [6, 1.9, 8], material: 'cobblestone_mossy' },
  // Esconderijo: túnel baixo, só passa agachado.
  { kind: 'block', at: [-16.75, 1.4, 10], size: [1.5, 0.5, 7.9], material: 'dark_planks', cut: 0.02 },
  { kind: 'block', at: [-14, 1.85, 10], size: [8.16, 0.2, 8.16], material: 'stone_bricks' },
  { kind: 'stairs', at: [-14, 0, 15.5], size: [3, 2.05, 3], material: 'stone_bricks' },
  { kind: 'stairs', at: [-8, 0, 10], turn: 1, size: [3, 2.05, 4], material: 'oak_planks', smooth: true },
  { kind: 'sandbags', at: [-14, 2.05, 6.4], length: 3.1 },
  { kind: 'fence', at: [-17.8, 2.05, 10], turn: 1, length: 7.6 },
  { kind: 'tree', at: [-16.4, 2.05, 12.4], height: 4.4 },
  { kind: 'crate', at: [-10.8, 2.05, 12.9] },
  { kind: 'barrel', at: [-11.8, 2.05, 13.4] },
  { kind: 'lamp', at: [-10.5, 2.05, 6.5] },
  { kind: 'dish', at: [-16.6, 2.05, 8], turn: 1 },
  { kind: 'bush', at: [-10.6, 0, 15], size: 0.9 },
];

const lanes: Piece[] = [
  { kind: 'hay', at: [-6.4, 0, 13.6], turn: 1 },
  { kind: 'well', at: [-16.6, 0, 3.2], stone: 'cobblestone' },
  { kind: 'cart', at: [17, 0, 5.4], turn: 2, load: 'burlap' },
  { kind: 'hedge', at: [10.2, 0, 4.4], length: 4.4 },
  { kind: 'hedge', at: [-16.4, 0, 18.4], length: 4.8, height: 1.9 },
  { kind: 'hedge', at: [10.5, 0, 17.6], length: 5, height: 1.8 },
  { kind: 'table', at: [6.4, 0, 9.6], turn: 1, width: 1.8 },
  { kind: 'pot', at: [7.5, 0, 14.4] },
  { kind: 'pot', at: [7.4, 0, 8.4], size: 0.8 },
  { kind: 'pot', at: [16.6, 0, 13.8], size: 0.9 },
  { kind: 'floor', at: [0, 0, 13], size: [4.4, 14.5], material: 'cobblestone', layer: 2 },
  { kind: 'floor', at: [5.6, 0, 11.5], size: [5, 2.2], material: 'cobblestone' },
  { kind: 'floor', at: [17.2, 0, 11], size: [3.4, 17], material: 'dirt' },
  { kind: 'stall', at: [18.3, 0, 11.5], turn: 1, width: 3.5, cloth: 'wool_blue' },
  { kind: 'crate', at: [18.9, 0, 8.6], size: 0.9 },
  { kind: 'barrel', at: [19.2, 0, 14.6] },
  { kind: 'crate', at: [3.7, 0, 13.4], size: 1.2 },
  { kind: 'crate', at: [4.9, 0, 13.8] },
  { kind: 'crate', at: [3.8, 1.2, 13.4], size: 0.8 },
  { kind: 'sandbags', at: [-1.6, 0, 8.4], length: 2.5 },
  { kind: 'barrel', at: [-4.6, 0, 16.2] },
  { kind: 'barrel', at: [-5.4, 0, 16.7] },
  { kind: 'barrel', at: [5.6, 0, 18.4] },
  { kind: 'rock', at: [-5, 0, 5.4], size: [1.9, 1.25, 1.6] },
  { kind: 'tree', at: [5.6, 0, 6], height: 5.6 },
  { kind: 'bush', at: [6.8, 0, 6.6] },
  { kind: 'lamp', at: [3, 0, 18] },
  { kind: 'lamp', at: [-3, 0, 6.4] },
  { kind: 'plants', at: [5, 0, 4.5], area: [5, 4], count: 9, material: 'triplet_lily' },
  { kind: 'plants', at: [-6, 0, 17], area: [5, 4], count: 9, material: 'grass' },
  { kind: 'plants', at: [-6, 0, 5], area: [4, 4], count: 8, material: 'grass' },
  { kind: 'plants', at: [-19.2, 0, 12], area: [1.2, 12], count: 10, material: 'mushroom_red' },
  { kind: 'opening', at: [12, 0, 0], size: [6, 4.2, 1.1], hole: { width: 3.2, height: 3.1, round: true }, material: 'stone_bricks_mossy' },
  { kind: 'block', at: [16.3, 0, 0], size: [2.6, 2.5, 0.9], material: 'stone_bricks' },
  { kind: 'block', at: [8.3, 0, 0], size: [1.4, 1.2, 0.9], material: 'cobblestone_mossy', cut: 0.15 },
  { kind: 'rock', at: [18.9, 0, 2], size: [1.5, 1, 1.3] },
  { kind: 'opening', at: [25, 0, 0], size: [6, 3.8, 1], hole: { width: 3.2, height: 3, round: true }, material: 'stone_bricks_mossy' },
  { kind: 'block', at: [20.6, 0, 0], size: [2.8, 1.3, 0.9], material: 'cobblestone_mossy', cut: 0.15 },
];

/** Fazenda, no leste: celeiro com feno, pomar e cerca. */
const farm: Piece[] = [
  ...buildHouse({
    at: [25.6, 11.5],
    size: [7, 9.5],
    height: 3.8,
    wall: 'dark_planks',
    trim: 'oak_planks',
    floor: 'dirt',
    north: 'arch',
    west: 'door',
    south: 'arch',
    roof: 'gable',
    rise: 3,
  }),
  { kind: 'hay', at: [27.4, BASE, 9.6], turn: 1 },
  { kind: 'crate', at: [23.2, BASE, 14.8], size: 1.2 },
  { kind: 'crate', at: [24.4, BASE, 15.1] },
  { kind: 'barrel', at: [23, BASE, 8.2] },
  { kind: 'fence', at: [22.2, 0, 4.6], length: 3.6 },
  { kind: 'cart', at: [27.6, 0, 4], turn: 3, load: 'hay' },
  { kind: 'tree', at: [21.4, 0, 17.6], height: 4.6 },
  { kind: 'tree', at: [28.4, 0, 18], height: 5 },
  { kind: 'plants', at: [25, 0, 3], area: [8, 3], count: 14, material: 'grass' },
  { kind: 'lamp', at: [21, 0, 8] },
];

/** Cemitério e capela em ruínas, no oeste. */
const graveyard: Piece[] = [
  ...[3.6, 6.4, 9.2].flatMap((z) =>
    [-28, -25.6, -23.2].map((x): Piece => ({ kind: 'tomb', at: [x, 0, z + (x === -25.6 ? 0.5 : 0)] })),
  ),
  { kind: 'fence', at: [-21, 0, 5.4], turn: 1, length: 6 },
  { kind: 'fence', at: [-26.5, 0, 1.4], length: 5 },
  { kind: 'opening', at: [-25.4, 0, 12], size: [7, 4.2, 0.7], hole: { width: 2.4, height: 3, round: true }, material: 'stone_bricks_mossy' },
  { kind: 'block', at: [-28.5, 0, 14.6], size: [0.7, 2.6, 4.5], material: 'stone_bricks_mossy', cut: 0.16 },
  { kind: 'block', at: [-22.3, 0, 13.8], size: [0.7, 1.3, 3], material: 'stone_bricks_mossy', cut: 0.16 },
  { kind: 'bench', at: [-25.4, 0, 14.4], turn: 2 },
  { kind: 'bench', at: [-25.4, 0, 16], turn: 2 },
  { kind: 'column', at: [-27.2, 0, 17.6], height: 3.4, material: 'stone', broken: true },
  { kind: 'column', at: [-23.4, 0, 17.6], height: 2, material: 'stone', broken: true },
  { kind: 'tree', at: [-28.2, 0, 11], height: 5.8 },
  { kind: 'bush', at: [-21.4, 0, 10.6] },
  { kind: 'lamp', at: [-21, 0, 1.6] },
  { kind: 'plants', at: [-25.5, 0, 7], area: [8, 8], count: 16, material: 'mushroom_red' },
];

/** Bairro do mercado, entre as duas muralhas. */
const market: Piece[] = [
  { kind: 'floor', at: [0, 0, 27], size: [5, 15], material: 'cobblestone' },
  { kind: 'floor', at: [0, 0, 28], size: [26, 3], material: 'cobblestone', layer: 2 },
  { kind: 'stall', at: [-4.6, 0, 23.8], turn: 3, width: 3.5, cloth: 'wool_blue' },
  { kind: 'stall', at: [-4.6, 0, 31.6], turn: 3, width: 3, cloth: 'wool_red' },
  { kind: 'stall', at: [4.6, 0, 23.8], turn: 1, width: 3.5, cloth: 'wool_red' },
  { kind: 'stall', at: [4.6, 0, 31.6], turn: 1, width: 3, cloth: 'wool_blue' },
  { kind: 'crate', at: [-6.6, 0, 26.2], size: 1.2 },
  { kind: 'crate', at: [6.4, 0, 26.4], size: 1.2 },
  { kind: 'crate', at: [6.4, 1.2, 26.4], size: 0.8 },
  { kind: 'barrel', at: [7.4, 0, 30] },
  { kind: 'pot', at: [-7, 0, 30.2] },
  { kind: 'pot', at: [-7.6, 0, 29.4], size: 0.8 },
  { kind: 'lamp', at: [2.9, 0, 27.4] },
  { kind: 'lamp', at: [-2.9, 0, 29.2] },
  { kind: 'cart', at: [0.6, 0, 24.6], turn: 1, load: 'burlap' },
  // Boteco na porta da estalagem.
  { kind: 'barTable', at: [-7.9, 0, 22.6] },
  { kind: 'chair', at: [-7.9, 0, 23.55] },
  { kind: 'chair', at: [-8.85, 0, 22.6], turn: 3 },
  { kind: 'payphone', at: [3.7, 0, 21.2], turn: 2 },
  { kind: 'pole', at: [8.9, 0, 32.4], wires: 11 },
  { kind: 'pole', at: [8.9, 0, 21.4] },
  { kind: 'waterTank', at: [28.2, 0, 22.4], legs: 2.2 },
  // Estalagem de dois andares.
  ...twoStoryHouse({
    at: [-14.5, 27.4],
    size: [9, 9],
    wall: 'plaster',
    north: 'window',
    south: 'door',
    east: 'door',
    roof: 'gable',
  }),
  { kind: 'table', at: [-13, BASE, 25.4], stools: true },
  { kind: 'table', at: [-12.8, BASE, 30], width: 1.6, stools: true },
  { kind: 'barrel', at: [-16, BASE, 24.2] },
  { kind: 'shelf', at: [-14.2, BASE, 23.6] },
  { kind: 'bed', at: [-11.4, UPPER_FLOOR, 24.6], cloth: 'wool_blue' },
  { kind: 'bed', at: [-11.4, UPPER_FLOOR, 29.8], cloth: 'wool_blue' },
  { kind: 'wardrobe', at: [-14, UPPER_FLOOR, 31], cloth: 'wool_blue' },
  { kind: 'rug', at: [-13.6, UPPER_FLOOR, 27.4], size: [2.6, 1.8], cloth: 'wool_blue' },
  // Igreja com torre.
  ...buildHouse({
    at: [14.6, 27.4],
    size: [8.5, 11],
    height: 5,
    wall: 'stone_bricks',
    trim: 'stone',
    floor: 'stone',
    north: 'arch',
    west: 'arch',
    south: 'window',
    east: 'window',
    roof: 'gable',
    rise: 3.6,
  }),
  { kind: 'tower', at: [21.2, 0, 31], height: 9 },
  ...[26.4, 28.4, 30.4].flatMap((z) =>
    [12.9, 16.3].map((x): Piece => ({ kind: 'bench', at: [x, BASE, z], width: 2.2 })),
  ),
  { kind: 'table', at: [14.6, BASE, 24], width: 2.2 },
  { kind: 'rug', at: [14.6, BASE, 27.6], size: [1.2, 6.5], cloth: 'wool_red' },
  // Moinho e horta.
  { kind: 'windmill', at: [-26, 0, 28.6] },
  { kind: 'fence', at: [-21, 0, 31.8], turn: 1, length: 3.6 },
  { kind: 'hay', at: [-21.6, 0, 22.4], turn: 3 },
  { kind: 'well', at: [25.8, 0, 24.4], stone: 'cobblestone' },
  { kind: 'tree', at: [26.6, 0, 29.6], height: 5.4 },
  { kind: 'hedge', at: [22.6, 0, 24.6], turn: 1, length: 5 },
  { kind: 'hedge', at: [-8.4, 0, 33], length: 2.4 },
  { kind: 'bush', at: [28, 0, 32] },
  { kind: 'plants', at: [25.6, 0, 28], area: [7, 9], count: 14, material: 'golden_poppy' },
  { kind: 'plants', at: [-25.5, 0, 24], area: [7, 4], count: 10, material: 'triplet_lily' },
];

const center: Piece[] = [
  { kind: 'floor', at: [0, 0, 0], size: [13, 12], material: 'stone_bricks' },
  { kind: 'fountain', at: [0, 0, 0] },
];

const scenery: Piece[] = [
  ...Array.from({ length: 32 }, (_, i): Piece => {
    const angle = (i / 32) * Math.PI * 2;
    const spread = 1 + ((i * 7) % 5) * 0.09;
    return {
      kind: 'tree',
      at: [Math.cos(angle) * 41 * spread, 0, Math.sin(angle) * 53 * spread],
      height: 8 + ((i * 5) % 4),
      simple: true,
    };
  }),
  ...Array.from({ length: 12 }, (_, i): Piece => {
    const angle = (i / 12) * Math.PI * 2 + 0.3;
    return {
      kind: 'hill',
      at: [Math.cos(angle) * 86, 0, Math.sin(angle) * 94],
      size: [52, 13 + ((i * 5) % 4) * 5, 44],
    };
  }),
];

const posters: Placement[] = [
  { at: [29.96, 1.3, 2.6], turn: 1 },
  { at: [29.96, 1.3, 21.6], turn: 1 },
  { at: [-29.96, 1.3, 2.6], turn: 3 },
  { at: [-29.96, 1.3, 21.6], turn: 3 },
  { at: [14.56, 1.35, 13.6], turn: 1 },
  { at: [7.96, 1.2, 13.7], turn: 1 },
  { at: [9, 1.1, 19.51] },
  { at: [-9, 1.1, 33.51] },
  { at: [-6, 1.3, 41.96] },
  { at: [-12, 0.3, 5.96] },
  { at: [-9.96, 1.3, 24.6], turn: 3 },
  { at: [-10.44, 4.9, 24.9], turn: 1 },
  { at: [18.81, 1.4, 23.2], turn: 3 },
];

const snacks = bothSnacks([
  { kind: 'coxinha', at: [-7.9, BAR_TABLE_TOP, 22.6] },
  { kind: 'guarana', at: [11, BASE, 11] },
  { kind: 'guarana', at: [-24.4, 0, 8] },
]);

export const vila: GameMap = {
  id: 'vila',
  name: 'vila',
  about: 'praça, mercado, fazenda, cemitério e igreja.',
  halfSize: [X, Z],
  pieces: [
    ...bothHalves([
      ...walls,
      ...gate(20),
      ...gate(34),
      ...shift(spawnArea, 0, 14),
      ...cottage,
      ...terrace,
      ...lanes,
      ...farm,
      ...graveyard,
      ...market,
    ]),
    ...center,
  ],
  scenery,
  posterSpots: [...posters, ...posters.map(opposite)],
  snacks,
  spawns: bothSpawns([0, -2, 2, -4, 4].map((x) => [x, 0.1, 39.5] as const)),
  ground: 'grass_top',
  voidY: -10,
  atmosphere: {
    horizon: '#cfe6ee',
    zenith: '#5fa6dc',
    sun: '#ffe9c4',
    sunPower: 2.6,
    ambient: '#d4ebff',
    bounce: '#8c7a5c',
    fog: [60, 170],
  },
};
