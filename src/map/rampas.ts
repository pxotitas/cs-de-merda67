import type { Piece } from '../pieces';
import { opposite } from '../pieces/transform';
import type { Placement } from '../pieces/types';
import { bothHalves, bothSpawns } from './symmetry';
import type { GameMap } from './types';

const TOP = 16;

const spawnIsland: Piece[] = [
  { kind: 'island', at: [0, TOP, 64], size: [20, 12], top: 'grass_top' },
  { kind: 'floor', at: [0, TOP, 62.5], size: [6, 9], material: 'stone_bricks' },
  { kind: 'picture', at: [-6.4, TOP, 58.6], turn: 2, size: [3, 2.8], image: 'baldi', frame: 0.18 },
  { kind: 'tree', at: [7.6, TOP, 67], height: 5 },
  { kind: 'block', at: [0, TOP, 69.4], size: [8, 3.2, 0.8], material: 'stone_bricks_mossy', cut: 0.15 },
  { kind: 'lamp', at: [3.6, TOP, 58.8] },
  { kind: 'lamp', at: [-3.6, TOP, 58.8] },
  { kind: 'bush', at: [-8, TOP, 67.6] },
  { kind: 'plants', at: [6, TOP, 62], area: [5, 5], count: 9, material: 'golden_poppy' },
];

const surfRoute: Piece[] = [
  { kind: 'ramp', at: [0, TOP - 7.5, 42], size: [7, 6.5, 27], material: 'wool_blue' },
  { kind: 'ramp', at: [0, TOP - 14, 20.5], size: [7, 6.5, 12], material: 'wool_blue' },
];

/** Caminho de bhop: cada bloco fica um pulo correndo à frente e um pouco mais baixo. */
const bhopRoute: Piece[] = Array.from({ length: 9 }, (_, i): Piece => ({
  kind: 'block',
  at: [-9.5 + Math.sin(i * 1.1) * 0.4, TOP - 2 - i * 1.45, 54.2 - i * 4.9],
  size: [2.6, 0.6, 2.6],
  material: i % 2 ? 'stone_bricks' : 'oak_planks',
  cut: 0.12,
}));

const arenaHalf: Piece[] = [
  { kind: 'crate', at: [5, 0, 9.5], size: 1.4 },
  { kind: 'crate', at: [6.4, 0, 9.2] },
  { kind: 'sandbags', at: [-5, 0, 9], length: 3.1 },
  { kind: 'opening', at: [10, 0, 4.5], size: [6, 3.6, 0.8], hole: { width: 2.2, height: 2.6, round: true }, material: 'stone_bricks_mossy' },
  { kind: 'block', at: [-10.5, 0, 5], size: [4.5, 2.6, 0.8], material: 'stone_bricks' },
  { kind: 'hay', at: [-13, 0, 9.6], turn: 3 },
  { kind: 'barrel', at: [-8.6, 0, 6] },
  { kind: 'barrel', at: [13.6, 0, 5.7] },
  { kind: 'hedge', at: [12.6, 0, 10.6], length: 4 },
  { kind: 'lamp', at: [3.4, 0, 5.6] },
  { kind: 'tree', at: [-3.4, 0, 5], height: 4.6 },
];

const arena: Piece[] = [
  { kind: 'island', at: [0, 0, 0], size: [32, 25], top: 'grass_top' },
  { kind: 'floor', at: [0, 0, 0], size: [17, 17], material: 'stone_bricks' },
  { kind: 'fountain', at: [0, 0, 0] },
];

const scenery: Piece[] = Array.from({ length: 12 }, (_, i): Piece => {
  const angle = (i / 12) * Math.PI * 2 + 0.4;
  const size = 10 + ((i * 5) % 4) * 4;
  return {
    kind: 'island',
    at: [Math.cos(angle) * (52 + (i % 3) * 14), -8 + ((i * 7) % 6) * 5, Math.sin(angle) * 92],
    size: [size, size],
    top: 'grass_top',
  };
});

const posters: Placement[] = [
  { at: [-2, TOP + 1, 68.96] },
  { at: [2, TOP + 1, 68.96] },
  { at: [-10.5, 0.8, 5.44], turn: 2 },
  { at: [-10.5, 0.8, 4.56] },
  { at: [7.9, 1, 4.06] },
];

export const rampas: GameMap = {
  id: 'rampas',
  name: 'rampas',
  about: 'ilhas no céu. desça surfando ou no bhop até a arena.',
  halfSize: [26, 74],
  pieces: [...bothHalves([...spawnIsland, ...surfRoute, ...bhopRoute, ...arenaHalf]), ...arena],
  scenery,
  posterSpots: [...posters, ...posters.map(opposite)],
  spawns: bothSpawns([1.5, -1.5, 3, -3, 0].map((x) => [x, TOP + 0.1, 66] as const)),
  ground: null,
  voidY: -14,
  atmosphere: {
    horizon: '#d9ecf5',
    zenith: '#3f86cf',
    sun: '#fff0d2',
    sunPower: 2.6,
    ambient: '#dcefff',
    bounce: '#8fa2b5',
    fog: [70, 210],
  },
};
