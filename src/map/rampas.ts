import type { Piece } from '../pieces';
import { opposite } from '../pieces/transform';
import { BAR_TABLE_TOP } from '../pieces/barTable';
import type { Placement } from '../pieces/types';
import { house } from './buildings';
import { bothHalves, bothSnacks, bothSpawns } from './symmetry';
import type { GameMap } from './types';

const TOP = 22;
const BASE = 0.06;

const spawnIsland: Piece[] = [
  { kind: 'island', at: [0, TOP, 89], size: [36, 16], top: 'grass_top' },
  { kind: 'floor', at: [0, TOP, 88], size: [8, 13], material: 'stone_bricks' },
  { kind: 'picture', at: [-7.4, TOP, 82.6], turn: 2, size: [3.4, 3.2], image: 'baldi', frame: 0.18 },
  { kind: 'block', at: [0, TOP, 96.2], size: [12, 3.4, 0.8], material: 'stone_bricks_mossy', cut: 0.15 },
  { kind: 'tower', at: [-9, TOP, 94], height: 4 },
  { kind: 'tower', at: [9, TOP, 94], height: 4 },
  { kind: 'tree', at: [7.6, TOP, 86], height: 5 },
  { kind: 'tree', at: [-14.6, TOP, 91], height: 5.6 },
  { kind: 'lamp', at: [4, TOP, 82.4] },
  { kind: 'lamp', at: [-4, TOP, 82.4] },
  { kind: 'bush', at: [-8, TOP, 88.6] },
  { kind: 'bench', at: [13, TOP, 92], turn: 3 },
  { kind: 'waterTank', at: [-13.6, TOP, 86], legs: 2.2 },
  { kind: 'plants', at: [6, TOP, 84], area: [6, 5], count: 12, material: 'golden_poppy' },
];

const surfRoute: Piece[] = [
  { kind: 'ramp', at: [0, TOP - 7.5, 68.5], size: [7, 6.5, 19], material: 'wool_blue' },
  { kind: 'ramp', at: [0, TOP - 14, 48], size: [7, 6.5, 16], material: 'wool_blue' },
  { kind: 'ramp', at: [0, TOP - 20.5, 29.5], size: [7, 6.5, 15], material: 'wool_blue' },
];

/** Caminho de bhop: pulos seguidos, cada bloco um pouco mais baixo. */
const bhopRoute: Piece[] = Array.from({ length: 14 }, (_, i): Piece => ({
  kind: 'block',
  at: [-13 + Math.sin(i * 1.1) * 0.4, TOP - 2 - i * 1.3, 77.6 - i * 4.15],
  size: [2.4, 0.6, 2.6],
  material: i % 2 ? 'stone_bricks' : 'oak_planks',
  cut: 0.12,
}));

/** Caminho calmo: escadas e ilhotas, pra quem não quer pular. */
const walkRoute: Piece[] = [
  ...[0, 1, 2, 3].map((i): Piece => ({
    kind: 'stairs',
    at: [14, TOP - 5.5 * (i + 1), 75.5 - i * 15],
    turn: 2,
    size: [2.6, 5.5, 11],
    material: 'oak_planks',
    smooth: true,
  })),
  { kind: 'block', at: [14, -0.4, 22.8], size: [2.6, 0.4, 4.7], material: 'oak_planks' },
  ...[0, 1, 2].flatMap((i): Piece[] => {
    const z = 68 - i * 15;
    const y = TOP - 5.5 * (i + 1);
    return [
      { kind: 'island', at: [15.5, y, z], size: [8, 4.2], top: 'grass_top' },
      { kind: i === 1 ? 'hay' : 'bush', at: [17.8, y, z], turn: 1 },
      { kind: 'lamp', at: [12.4, y, z] },
    ];
  }),
];

const arenaHalf: Piece[] = [
  { kind: 'crate', at: [5, 0, 12.5], size: 1.4 },
  { kind: 'crate', at: [6.4, 0, 12.2] },
  { kind: 'sandbags', at: [-5, 0, 11], length: 3.1 },
  { kind: 'opening', at: [10, 0, 5], size: [6, 3.6, 0.8], hole: { width: 2.2, height: 2.8, round: true }, material: 'stone_bricks_mossy' },
  { kind: 'block', at: [-10.5, 0, 6], size: [4.5, 2.6, 0.8], material: 'stone_bricks' },
  { kind: 'hay', at: [-18.6, 0, 14.6], turn: 3 },
  { kind: 'barrel', at: [-8.6, 0, 7] },
  { kind: 'barrel', at: [13.6, 0, 6.2] },
  { kind: 'hedge', at: [19.4, 0, 9], turn: 1, length: 5 },
  { kind: 'lamp', at: [3.4, 0, 7.6] },
  { kind: 'lamp', at: [-13, 0, 13.6] },
  { kind: 'tree', at: [-4, 0, 6.4], height: 4.6 },
  ...house({
    at: [-17.4, 6],
    size: [7, 7],
    wall: 'plaster',
    north: 'window',
    east: 'door',
    south: 'door',
    roof: 'flat',
    open: ['west'],
  }),
  { kind: 'stairs', at: [-21.8, 0, 6.6], size: [1.6, 3.7, 5.4], material: 'stone_bricks' },
  { kind: 'block', at: [-21.8, 0, 3.2], size: [1.6, 3.7, 1.4], material: 'stone_bricks' },
  { kind: 'wardrobe', at: [-19, BASE, 8.6], cloth: 'wool_blue' },
  { kind: 'table', at: [-17.6, BASE, 4.6], stools: true },
  { kind: 'barTable', at: [10, 0, 15.6] },
  { kind: 'chair', at: [10, 0, 16.55] },
  { kind: 'chair', at: [9.05, 0, 15.6], turn: 3 },
  { kind: 'payphone', at: [2.6, 0, 16.4] },
  { kind: 'dish', at: [-19.2, 3.7, 8], turn: 2 },
  { kind: 'column', at: [8, 0, 8.4], height: 3.6, material: 'stone' },
  { kind: 'column', at: [12, 0, 8.4], height: 2, material: 'stone', broken: true },
  { kind: 'rock', at: [14.4, 0, 12.6], size: [2, 1.2, 1.7] },
  { kind: 'plants', at: [16, 0, 12], area: [8, 6], count: 12, material: 'triplet_lily' },
];

const arena: Piece[] = [
  { kind: 'island', at: [0, 0, 0], size: [48, 41], top: 'grass_top' },
  { kind: 'floor', at: [0, 0, 0], size: [17, 17], material: 'stone_bricks' },
  { kind: 'floor', at: [0, 0, 0], size: [30, 3.4], material: 'cobblestone', layer: 2 },
  { kind: 'fountain', at: [0, 0, 0] },
];

const scenery: Piece[] = Array.from({ length: 14 }, (_, i): Piece => {
  const angle = (i / 14) * Math.PI * 2 + 0.4;
  const size = 10 + ((i * 5) % 4) * 4;
  return {
    kind: 'island',
    at: [Math.cos(angle) * (62 + (i % 3) * 14), -8 + ((i * 7) % 6) * 6, Math.sin(angle) * 112],
    size: [size, size],
    top: 'grass_top',
  };
});

const posters: Placement[] = [
  { at: [-3, TOP + 1, 95.76] },
  { at: [3, TOP + 1, 95.76] },
  { at: [-10.5, 0.8, 6.44], turn: 2 },
  { at: [-10.5, 0.8, 5.56] },
  { at: [7.9, 1, 4.56] },
  { at: [-13.86, 1.4, 8.2], turn: 3 },
];

const snacks = bothSnacks([
  { kind: 'coxinha', at: [10, BAR_TABLE_TOP, 15.6] },
  { kind: 'guarana', at: [-17.4, BASE, 7] },
]);

export const rampas: GameMap = {
  id: 'rampas',
  name: 'rampas',
  about: 'ilhas no céu. surf, bhop ou escada até a arena.',
  halfSize: [32, 100],
  pieces: [...bothHalves([...spawnIsland, ...surfRoute, ...bhopRoute, ...walkRoute, ...arenaHalf]), ...arena],
  scenery,
  posterSpots: [...posters, ...posters.map(opposite)],
  snacks,
  spawns: bothSpawns([1.5, -1.5, 3, -3, 0].map((x) => [x, TOP + 0.1, 91] as const)),
  ground: null,
  voidY: -16,
  atmosphere: {
    horizon: '#d9ecf5',
    zenith: '#3f86cf',
    sun: '#fff0d2',
    sunPower: 2.6,
    ambient: '#dcefff',
    bounce: '#8fa2b5',
    fog: [80, 230],
  },
};
