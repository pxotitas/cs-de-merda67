import type { Piece } from '../pieces';
import { AIR, at, block, crates, plan, ring } from './build';
import { outskirts, WIDER } from './lots';
import { camp, cottage, grove, keep, ruin, siege } from './lots/country';

const X = 27;
const Z = 38;
const TOP = 4;

/** Muralha grossa do castelo, com passarela em cima e escada por dentro. */
const rampart: Piece[] = [
  { kind: 'opening', at: [0, 0, 20], size: [6, TOP, 3], hole: { width: 3.4, height: 3.1, round: true }, material: 'stone_bricks' },
  ...[-11, 11].map((x): Piece => ({ kind: 'wall', at: [x, 0, 20], size: [16, TOP, 3], material: 'stone_bricks' })),
  ...[-22.6, 22.6].map((x): Piece => ({ kind: 'opening', at: [x, 0, 20], size: [7.2, TOP, 3], hole: { width: 2.4, height: 2.8, round: true }, material: 'stone_bricks_mossy' })),
  ...Array.from({ length: 17 }, (_, i) => block([-24 + i * 3, TOP - 0.02, 18.75], [1.5, 0.85, 0.45], 'stone')),
  ...[-12, 12].map((x): Piece => ({ kind: 'stairs', at: [x, 0, 24.4], size: [3, TOP, 5.8], material: 'stone_bricks' })),
  ...[-6.5, 6.5].map((x): Piece => ({ kind: 'cannon', at: [x, TOP, 20.4] })),
];

export const castelo = plan({
  id: 'castelo',
  name: 'castelo',
  about: 'dois castelos, um campo de batalha no meio e canhão que não funciona.',
  half: [X + WIDER, Z],
  ground: 'grass_top',
  wall: { material: 'stone_bricks', height: 5.5 },
  air: AIR.limpo,
  blue: [
    ...outskirts(X, [7, 18.5, 30], [siege, cottage({ wall: 'stone_bricks', trim: 'dark_planks', roof: 'gable' }), camp, grove(null), keep, cottage({ wall: 'plaster', trim: 'dark_planks', roof: 'gable' }), ruin('stone_bricks_mossy'), camp, grove(null), siege, ruin('stone_bricks'), keep]),
    ...rampart,
    { kind: 'floor', at: [0, 0, 27], size: [5, 20], material: 'cobblestone' },
    { kind: 'flag', at: [-4.4, 0, 17.4], cloth: 'wool_blue', height: 6 },
    { kind: 'flag', at: [3.2, 0, 17.4], cloth: 'wool_blue', height: 6 },
    { kind: 'tower', at: [-25, 0, 35.6], height: 7 },
    { kind: 'tower', at: [25, 0, 35.6], height: 7 },
    { kind: 'well', at: [8, 0, 31], stone: 'stone_bricks' },
    { kind: 'stall', at: [-18.6, 0, 30], width: 4, cloth: 'wool_blue' },
    { kind: 'hay', at: [19, 0, 30], turn: 2 },
    { kind: 'cart', at: [-7, 0, 13], turn: 1, load: 'hay' },
    { kind: 'table', at: [17, 0, 25.4], stools: true },
    // Campo: ruínas, pedras e árvores.
    { kind: 'opening', at: [-14, 0, 8], size: [7, 4, 0.9], hole: { width: 2.8, height: 3, round: true }, material: 'stone_bricks_mossy', cap: true },
    block([-18.6, 0, 9.6], [0.9, 2.4, 4], 'stone_bricks_mossy', 0.15),
    { kind: 'column', at: [13, 0, 9], height: 3.6, material: 'stone' },
    { kind: 'column', at: [17, 0, 9], height: 2, material: 'stone', broken: true },
    { kind: 'column', at: [13, 0, 4.6], height: 2.4, material: 'stone', broken: true },
    { kind: 'rock', at: [4.6, 0, 10.4], size: [2.6, 1.6, 2.2] },
    { kind: 'rock', at: [-5.4, 0, 4.6], size: [2.2, 1.3, 2] },
    { kind: 'tree', at: [22.6, 0, 12], height: 6 },
    { kind: 'tree', at: [-23, 0, 13.6], height: 5.4 },
    { kind: 'bush', at: [21.6, 0, 5], size: 1.2 },
    { kind: 'sandbags', at: [8.6, 0, 14.4], length: 3.1 },
    { kind: 'plants', at: [0, 0, 8], area: [30, 10], count: 22, material: 'golden_poppy' },
    { kind: 'prop', model: 'catapulta', at: [-19, 0, 15] },
    { kind: 'prop', model: 'balista', at: [7.4, 0, 8] },
    { kind: 'fence', at: [-8, 0, 7.6], length: 4 },
    { kind: 'tree', at: [12, 0, 34.6], height: 5 },
    { kind: 'hay', at: [-11, 0, 33.6] },
    { kind: 'bench', at: [4.4, 0, 33], turn: 1 },
    ...at('lamp', [-3.4, 25], [3.4, 25]),
    ...at('barrel', [-9, 23], [15, 22.6], [-22.4, 26], [10.4, 8], [-10, 11]),
    ...crates([-16, 24.6, 1.2], [20.6, 24.4, 1.2], [-2.4, 12.4, 1.1]),
  ],
  center: [{ kind: 'fountain', at: [0, 0, 0] }, { kind: 'floor', at: [0, 0, 0], size: [9, 9], material: 'stone_bricks' }],
  snacks: [
    { kind: 'queijo', at: [0, TOP, 20.4] },
    { kind: 'maçã', at: [-14, 0, 11] },
    { kind: 'maçã', at: [22, 0, 8.4] },
    { kind: 'pão', at: [42, 0, 12.5] },
    { kind: 'queijo', at: [-31, 0, 13.5] },
  ],
  scenery: [
    ...ring(32, 70, 60, (spot, i): Piece => ({ kind: 'tree', at: spot, height: 8 + ((i * 5) % 4), simple: true })),
    ...ring(11, 112, 100, (spot, i): Piece => ({ kind: 'hill', at: spot, size: [54, 16 + ((i * 5) % 4) * 6, 44] })),
  ],
});
