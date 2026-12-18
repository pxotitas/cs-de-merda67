import type { Piece } from '../pieces';
import { opposite } from '../pieces/transform';
import type { Placement } from '../pieces/types';
import { bothHalves, bothSpawns } from './symmetry';
import type { GameMap } from './types';

const X = 20;
const Z = 28;
const WALL = 4.5;

/** Metade azul (z > 0). A vermelha é esta mesma girada 180°, então o mapa é sempre justo. */
const walls: Piece[] = [
  { kind: 'block', at: [0, 0, Z + 0.5], size: [2 * X + 2, WALL, 1], material: 'stone_bricks' },
  { kind: 'block', at: [X + 0.5, 0, Z / 2], size: [1, WALL, Z], material: 'stone_bricks' },
  { kind: 'block', at: [-X - 0.5, 0, Z / 2], size: [1, WALL, Z], material: 'stone_bricks' },
  { kind: 'tower', at: [X + 0.5, 0, Z + 0.5], height: 6 },
  { kind: 'tower', at: [-X - 0.5, 0, Z + 0.5], height: 6 },
  ...Array.from({ length: 18 }, (_, i): Piece => ({
    kind: 'block',
    at: [-17 + i * 2, WALL - 0.05, Z + 0.5],
    size: [1, 0.75, 1.15],
    material: 'stone',
  })),
  ...[X + 0.5, -X - 0.5].flatMap((x) =>
    Array.from({ length: 13 }, (_, i): Piece => ({
      kind: 'block',
      at: [x, WALL - 0.05, 1 + i * 2],
      size: [1.15, 0.75, 1],
      material: 'stone',
    })),
  ),
  ...[4, 12, 23].flatMap((z) =>
    [X - 0.1, -X + 0.1].map((x): Piece => ({
      kind: 'block',
      at: [x, 0, z],
      size: [0.6, 3.4, 1],
      material: 'stone_bricks_mossy',
      cut: 0.15,
    })),
  ),
];

const gate: Piece[] = [
  { kind: 'opening', at: [0, 0, 20], size: [5, 4.4, 1.2], hole: { width: 3, height: 3.2, round: true }, material: 'stone_bricks' },
  { kind: 'roof', at: [0, 4.4, 20], size: [1.8, 0.9, 5.4], turn: 1, material: 'roof_tiles', gable: 'stone_bricks' },
  ...[14, -14].map((x): Piece => ({
    kind: 'opening',
    at: [x, 0, 20],
    size: [4, 3.8, 1],
    hole: { width: 2.4, height: 2.8, round: true },
    material: 'stone_bricks_mossy',
  })),
  ...[7.25, -7.25].map((x): Piece => ({ kind: 'block', at: [x, 0, 20], size: [9.5, 3.4, 0.9], material: 'stone_bricks' })),
  ...[18, -18].map((x): Piece => ({ kind: 'block', at: [x, 0, 20], size: [4, 3.4, 0.9], material: 'stone_bricks' })),
];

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

const house: Piece[] = [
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
  { kind: 'plants', at: [-19, 0, 12], area: [1.4, 12], count: 10, material: 'mushroom_red' },
  { kind: 'opening', at: [12, 0, 0], size: [6, 4.2, 1.1], hole: { width: 3.2, height: 3.1, round: true }, material: 'stone_bricks_mossy' },
  { kind: 'block', at: [16.3, 0, 0], size: [2.6, 2.5, 0.9], material: 'stone_bricks' },
  { kind: 'block', at: [8.3, 0, 0], size: [1.4, 1.2, 0.9], material: 'cobblestone_mossy', cut: 0.15 },
  { kind: 'rock', at: [18.9, 0, 2], size: [1.5, 1, 1.3] },
];

const center: Piece[] = [
  { kind: 'floor', at: [0, 0, 0], size: [13, 12], material: 'stone_bricks' },
  { kind: 'fountain', at: [0, 0, 0] },
];

const scenery: Piece[] = [
  ...Array.from({ length: 26 }, (_, i): Piece => {
    const angle = (i / 26) * Math.PI * 2;
    const spread = 1 + ((i * 7) % 5) * 0.09;
    return {
      kind: 'tree',
      at: [Math.cos(angle) * 32 * spread, 0, Math.sin(angle) * 40 * spread],
      height: 8 + ((i * 5) % 4),
    };
  }),
  ...Array.from({ length: 12 }, (_, i): Piece => {
    const angle = (i / 12) * Math.PI * 2 + 0.3;
    return {
      kind: 'hill',
      at: [Math.cos(angle) * 88, 0, Math.sin(angle) * 92],
      size: [52, 13 + ((i * 5) % 4) * 5, 44],
    };
  }),
];

const posters: Placement[] = [
  { at: [19.96, 1.3, 7.6], turn: 1 },
  { at: [19.96, 1.3, 17], turn: 1 },
  { at: [-19.96, 1.3, 7], turn: 3 },
  { at: [-19.96, 1.3, 16], turn: 3 },
  { at: [14.56, 1.35, 13.6], turn: 1 },
  { at: [7.96, 1.2, 13.7], turn: 1 },
  { at: [9, 1.1, 19.51] },
  { at: [-6, 1.3, 27.96] },
  { at: [-12, 0.3, 5.96] },
];

export const vila: GameMap = {
  id: 'vila',
  name: 'vila',
  about: 'praça, casas e becos. bom pra qualquer número de gente.',
  halfSize: [X, Z],
  pieces: [...bothHalves([...walls, ...gate, ...spawnArea, ...house, ...terrace, ...lanes]), ...center],
  scenery,
  posterSpots: [...posters, ...posters.map(opposite)],
  spawns: bothSpawns([0, -2, 2, -4, 4].map((x) => [x, 0.1, 25.5] as const)),
  ground: 'grass_top',
  voidY: -10,
  atmosphere: {
    horizon: '#cfe6ee',
    zenith: '#5fa6dc',
    sun: '#ffe9c4',
    sunPower: 2.6,
    ambient: '#d4ebff',
    bounce: '#8c7a5c',
    fog: [45, 150],
  },
};
