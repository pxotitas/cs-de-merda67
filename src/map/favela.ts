import type { Piece } from '../pieces';
import { BAR_TABLE_TOP } from '../pieces/barTable';
import { AIR, at, block, crates, plan, ring, ROOF, terrace } from './build';
import { twoStoryHouse, UPPER_FLOOR } from './buildings';
import { outskirts, WIDER } from './lots';
import { buildingSite, junkyard, market, pitch, slabHouse, townhouse } from './lots/urban';

/** Boteco: mesa amarela, cadeiras e toldo. */
const bar = (x: number, z: number): Piece[] => [
  { kind: 'barTable', at: [x, 0, z] },
  { kind: 'chair', at: [x, 0, z + 0.95] },
  { kind: 'chair', at: [x - 0.95, 0, z], turn: 3 },
];

export const favela = plan({
  id: 'favela',
  name: 'favela',
  about: 'laje, beco, boteco e fio pra todo lado. dá pra ir de telhado em telhado.',
  half: [24 + WIDER, 34],
  ground: 'asphalt',
  wall: { material: 'brick_red', height: 5 },
  air: AIR.quente,
  blue: [
    ...outskirts(24, [6, 17, 28], [slabHouse('plaster', 'brick_red'), pitch, townhouse('brick_red', 'stone'), junkyard('wool_blue'), slabHouse('brick_red', 'plaster'), market('wool_red', 'plastic_yellow'), townhouse('plaster', 'brick_red'), market('leaves', 'wool_red'), slabHouse('brick_red', 'stone'), slabHouse('clay', 'plaster'), buildingSite('brick_red'), junkyard('plastic_orange')]),
    ...terrace({ at: [-14.6, 21], size: [8, 8], wall: 'brick_red', trim: 'stone', floor: 'oak_planks', north: 'door', south: 'door', open: ['north'] }, 1),
    ...terrace({ at: [14.2, 21.4], size: [8.4, 8], wall: 'plaster', trim: 'brick_red', floor: 'dark_planks', north: 'door', south: 'door' }, -1),
    ...twoStoryHouse({ at: [15.4, 7.6], size: [9, 9], wall: 'brick_red', trim: 'stone', floor: 'oak_planks', north: 'door', south: 'window', east: 'door', roof: 'flat' }),
    ...terrace({ at: [-13.4, 7.4], size: [8, 8], wall: 'brick_red', trim: 'plaster', floor: 'dark_planks', north: 'door', south: 'door', open: ['south'] }, -1),
    // Ponte de tábua entre as duas lajes do oeste.
    { kind: 'bridge', at: [-14, ROOF, 14.2], size: [1.5, 6.6] },
    { kind: 'waterTank', at: [-16.6, ROOF, 19] },
    { kind: 'waterTank', at: [16.4, ROOF, 19.6] },
    { kind: 'waterTank', at: [20.6, 0, 14.6], legs: 2.2 },
    { kind: 'dish', at: [-11.6, ROOF, 5] },
    { kind: 'dish', at: [12.4, ROOF, 23.4], turn: 3 },
    { kind: 'sandbags', at: [-15.2, ROOF, 4.6], length: 2.5 },
    ...bar(-5.4, 15.4),
    ...bar(4.6, 26.4),
    { kind: 'awning', at: [-5.2, 3, 15.6], size: [4, 3], cloth: 'wool_red', legs: true },
    { kind: 'payphone', at: [7.4, 0, 13.4], turn: 3 },
    { kind: 'pole', at: [7.6, 0, 29.4], wires: 15 },
    { kind: 'pole', at: [7.6, 0, 14.4], wires: 13 },
    { kind: 'pole', at: [7.6, 0, 1.4] },
    { kind: 'pole', at: [-7.4, 0, 28], wires: 14 },
    { kind: 'pole', at: [-7.4, 0, 14] },
    { kind: 'car', at: [2.4, 0, 8.6], model: 'kombi', paint: 'tinta azul' },
    { kind: 'car', at: [-2.6, 0, 22], turn: 1, paint: 'tinta vermelha' },
    ...([[22.5, 6, 'sedan', 'tinta amarela', 0], [-22.3, 6.5, 'jipe', 'tinta verde', 2], [5.4, 20.6, 'taxi', 'tinta amarela', 0]] as const).map(([x, z, model, paint, turn]): Piece => ({ kind: 'car', at: [x, 0, z], model, paint, turn })),
    ...at('barrel', [8.4, 17], [-8.2, 12], [20.6, 26.4], [-20.8, 14.2], [5.6, 4.4]),
    ...crates([-4.6, 9.6, 1.2], [-5.9, 9.9], [20.4, 18], [8.6, 28.4], [-20.6, 27, 1.3]),
    { kind: 'bed', at: [-16.8, 0.06, 23], cloth: 'wool_blue' },
    { kind: 'shelf', at: [17, 0.06, 24.7], turn: 2 },
    { kind: 'table', at: [16.6, 0.06, 8], stools: true },
    { kind: 'bed', at: [18.2, UPPER_FLOOR, 5], cloth: 'wool_red' },
    { kind: 'bush', at: [-21, 0, 22], size: 1.1 },
    { kind: 'prop', model: 'sofa', at: [-20.6, 0, 18.4], turn: 3 },
    { kind: 'prop', model: 'privada', at: [21.6, 0, 30.4], turn: 1 },
    { kind: 'prop', model: 'cone', at: [-1.4, 0, 27] },
    { kind: 'prop', model: 'cone', at: [4.6, 0, 11.6] },
    { kind: 'stall', at: [-12, 0, 29.6], width: 4, cloth: 'plastic_yellow' },
    { kind: 'tree', at: [-20.4, 0, 31], height: 4.8 },
    { kind: 'tree', at: [12, 0, 31], height: 4.4 },
    { kind: 'bush', at: [21.6, 0, 2.6], size: 1 },
    { kind: 'pot', at: [-9.6, 0, 26.2] },
    { kind: 'car', at: [17.6, 0, 30.6], turn: 1, paint: 'tinta branca' },
    { kind: 'floor', at: [0, 0, 17], size: [7, 30], material: 'cobblestone' },
  ],
  center: [block([0, 0, 0], [5, 1.1, 0.6], 'brick_red')],
  snacks: [
    { kind: 'coxinha', at: [-5.4, BAR_TABLE_TOP, 15.4] },
    { kind: 'guaraná', at: [4.6, BAR_TABLE_TOP, 26.4] },
    { kind: 'guaraná', at: [-13.4, ROOF, 8.6] },
    { kind: 'coxinha', at: [38, 0, 26.5] },
    { kind: 'guaraná', at: [-39, 0, 16.5] },
  ],
  scenery: ring(38, 64, 56, ([x, , z], i): Piece => ({ kind: 'building', at: [x, 0, z], size: [7 + (i % 3) * 2, 6 + ((i * 7) % 6) * 2.2, 7], material: i % 3 === 0 ? 'plaster' : 'brick_red' })).concat(
    ring(10, 116, 108, ([x, y, z], i): Piece => ({ kind: 'hill', at: [x, y, z], size: [58, 22 + ((i * 5) % 4) * 6, 46] })),
  ),
});
