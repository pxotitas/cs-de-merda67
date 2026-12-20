import type { Piece } from '../pieces';
import type { SolidMaterial } from '../render/materials';
import { AIR, at, block, crates, plan, ring, ROOF, terrace } from './build';
import { house, twoStoryHouse, UPPER_FLOOR } from './buildings';

const X = 30;
const Z = 36;
const LINE_HEIGHT = 2.5;
const CLOTHES: readonly SolidMaterial[] = ['wool_red', 'wool_white', 'plastic_yellow', 'wool_blue', 'wool_white', 'plastic_orange'];

/** Varal: dois paus, corda e a roupa da semana. */
function clothesline(x: number, z: number, length: number, first = 0): Piece[] {
  const posts = [-1, 1].map((side) => block([x + (side * length) / 2, 0, z], [0.12, LINE_HEIGHT + 0.1, 0.12], 'oak_log_side', 0.01));
  const pieces = Math.floor((length - 0.6) / 0.95);
  return [
    ...posts,
    block([x, LINE_HEIGHT, z], [length, 0.04, 0.04], 'wool_white', 0),
    ...Array.from({ length: pieces }, (_, i): Piece => {
      const tall = 0.7 + ((i + first) % 3) * 0.2;
      return block([x - length / 2 + 0.75 + i * 0.95, LINE_HEIGHT - tall, z], [0.66, tall, 0.05], CLOTHES[(i + first) % CLOTHES.length], 0);
    }),
  ];
}

/** Tanque de lavar roupa, com a água dentro. */
const washtub = (x: number, z: number): Piece[] => [
  block([x, 0, z], [1.5, 0.85, 0.9], 'stone', 0.05),
  block([x, 0.85, z], [1.2, 0.03, 0.6], 'water', 0),
];

const pots = (...spots: [x: number, z: number][]): Piece[] => spots.map(([x, z]) => ({ kind: 'pot', at: [x, 0, z] }));

const home = (x: number, z: number, wall: SolidMaterial, trim: SolidMaterial, faces: 'east' | 'west'): Piece[] =>
  house({ at: [x, z], size: [7.4, 7], height: 3.3, wall, trim, floor: 'checker', east: faces === 'east' ? 'door' : 'window', west: faces === 'west' ? 'door' : 'window', roof: 'gable', ridge: 'northSouth', roofing: 'roof_tiles' });

export const vizinhanca = plan({
  id: 'vizinhanca',
  name: 'pátio da vizinhança',
  about: 'porta com porta, roupa no varal e todo mundo sabendo da vida de todo mundo.',
  half: [X, Z],
  ground: 'cobblestone',
  wall: { material: 'clay', height: 6 },
  air: AIR.quente,
  blue: [
    // O pátio grande, com porta dos dois lados.
    ...home(-16.6, 5.6, 'plaster', 'wool_blue', 'east'),
    ...home(-16.6, 15.4, 'clay', 'dark_planks', 'east'),
    ...home(16.6, 5.6, 'sandstone', 'oak_planks', 'west'),
    ...terrace({ at: [17.2, 15.6], size: [7.4, 7.4], wall: 'plaster', trim: 'brick_red', floor: 'checker', north: 'window', south: 'door' }, 1),
    ...clothesline(-6.6, 8.6, 5.4),
    ...clothesline(6.8, 12.6, 5.4, 2),
    ...washtub(-10.6, 10.5),
    ...washtub(11.2, 10.6),
    { kind: 'well', at: [0, 0, 14.4], stone: 'stone_bricks' },
    { kind: 'bench', at: [-10.9, 0, 5.6], turn: 3 },
    { kind: 'bench', at: [10.9, 0, 5.8], turn: 1 },
    { kind: 'lamp', at: [-9.6, 0, 18.2] },
    { kind: 'lamp', at: [9.8, 0, 18] },
    // O arco que leva pro pátio de trás.
    { kind: 'opening', at: [0, 0, 20.6], size: [9, 4.6, 0.8], hole: { width: 3, height: 3.1, round: true }, material: 'clay', cap: true },
    block([-9.2, 0, 20.6], [9.4, 3.2, 0.6], 'clay', 0.02),
    block([9.2, 0, 20.6], [9.4, 3.2, 0.6], 'clay', 0.02),
    // Pátio de trás: casa grande, quintal e oficina.
    ...twoStoryHouse({ at: [-19.4, 26.6], size: [9, 9], wall: 'plaster', trim: 'wool_red', floor: 'oak_planks', north: 'door', south: 'window', east: 'door', roof: 'flat' }),
    ...terrace({ at: [18.4, 27.4], size: [8, 8], wall: 'brick_red', trim: 'stone', floor: 'dark_planks', north: 'door', south: 'door' }, -1),
    ...clothesline(-7.6, 25.4, 5.4, 4),
    { kind: 'tree', at: [7.6, 0, 24.8], height: 5.2 },
    { kind: 'stall', at: [-6, 0, 31.8], width: 4, cloth: 'wool_red' },
    { kind: 'table', at: [6.6, 0, 30.4], stools: true },
    { kind: 'car', at: [-27, 0, 28], model: 'kombi', paint: 'tinta branca' },
    { kind: 'cart', at: [-12, 0, 31.6], load: 'hay' },
    { kind: 'prop', model: 'sofa', at: [26.6, 0, 20], turn: 1 },
    { kind: 'prop', model: 'privada', at: [27.4, 0, 31.6], turn: 1 },
    { kind: 'waterTank', at: [27, 0, 11], legs: 2.4 },
    { kind: 'waterTank', at: [17, ROOF, 29] },
    { kind: 'tree', at: [-26.4, 0, 18.4], height: 4.8 },
    { kind: 'bush', at: [-25.8, 0, 10], size: 1.1 },
    { kind: 'bush', at: [25.8, 0, 3.4], size: 1.1 },
    ...pots([-11.6, 1.6], [-11.8, 13.2], [11.8, 1.6], [-3.6, 19], [3.6, 19], [12.4, 21.9]),
    ...at('barrel', [-25.6, 4], [8.4, 33], [-13.6, 21.8]),
    ...crates([-25, 14, 1.3], [-24.6, 22.2], [23.4, 22.6, 1.2], [4.2, 5.6, 1.2], [-3.6, 2.8, 1.2], [26.4, 25, 1.2], [1.8, 26.8, 1.3]),
    { kind: 'table', at: [-17.6, 0.06, 15.2], stools: true },
    { kind: 'bed', at: [-18.4, 0.06, 4.6], cloth: 'wool_blue' },
    { kind: 'shelf', at: [17.6, 0.06, 8.4], turn: 2 },
    { kind: 'bed', at: [-21.6, UPPER_FLOOR, 24], cloth: 'wool_red' },
    { kind: 'table', at: [18.8, 0.06, 27], width: 1.8 },
    { kind: 'floor', at: [0, 0, 10], size: [5, 19], material: 'stone' },
    { kind: 'floor', at: [0, 0, 28], size: [16, 13], material: 'dirt' },
  ],
  center: [
    { kind: 'fountain', at: [0, 0, 0] },
  ],
  snacks: [
    { kind: 'sanduíche', at: [6.6, 0.88, 30.4] },
    { kind: 'café', at: [-17.6, 0.94, 15.2] },
    { kind: 'maçã', at: [18.4, ROOF, 25.6] },
    { kind: 'pão', at: [-26.6, 0, 7] },
  ],
  scenery: ring(34, 46, 54, ([x, , z], i): Piece => ({ kind: 'building', at: [x, 0, z], size: [8 + (i % 3) * 2, 7 + ((i * 5) % 4) * 1.8, 8], material: i % 2 === 0 ? 'plaster' : 'sandstone' })).concat(
    ring(9, 104, 112, ([x, y, z], i): Piece => ({ kind: 'hill', at: [x, y, z], size: [60, 20 + ((i * 5) % 4) * 5, 46] }), 0.5),
  ),
});
