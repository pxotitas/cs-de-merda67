import type { Piece } from '../pieces';
import { AIR, at, block, crates, plan, ring, terrace } from './build';
import { twoStoryHouse, UPPER_FLOOR } from './buildings';
import { outskirts, WIDER } from './lots';
import { buildingSite, junkyard, market, parking, slabHouse, square, townhouse } from './lots/urban';

const stripes = [3, 8, 13, 18, 23, 28].map((z): Piece => ({ kind: 'floor', at: [0, 0, z], size: [0.3, 2.4], material: 'wool_white', layer: 3 }));

export const cidade = plan({
  id: 'cidade',
  name: 'cidade',
  about: 'engarrafamento eterno. prédio dos dois lados e carro pra se esconder.',
  half: [24 + WIDER, 35],
  ground: 'stone',
  wall: { material: 'brick_red', height: 6 },
  air: AIR.cidade,
  blue: [
    ...outskirts(24, [6, 17, 28], [townhouse('stone', 'gun_dark'), parking, slabHouse('brick_red', 'stone', false), buildingSite('stone'), townhouse('plaster', 'stone'), square, square, slabHouse('plaster', 'stone', false), townhouse('brick_red', 'stone'), market('wool_blue', 'wool_red'), parking, junkyard('metal')]),
    { kind: 'floor', at: [0, 0, 17.5], size: [11, 35], material: 'asphalt' },
    ...stripes,
    ...twoStoryHouse({ at: [-14.6, 23], size: [10, 10], wall: 'brick_red', trim: 'stone', floor: 'oak_planks', north: 'window', south: 'door', east: 'door', roof: 'flat' }),
    ...twoStoryHouse({ at: [14.6, 10], size: [10, 10], wall: 'plaster', trim: 'gun_dark', floor: 'oak_planks', north: 'door', south: 'door', east: 'door', roof: 'flat' }),
    ...terrace({ at: [15, 25.4], size: [8, 8], wall: 'stone', trim: 'dark_planks', floor: 'dark_planks', west: 'door', south: 'door' }, 1),
    ...terrace({ at: [-15.4, 9.4], size: [8, 8], wall: 'plaster', trim: 'wool_blue', floor: 'oak_planks', east: 'door', north: 'door' }, -1),
    { kind: 'awning', at: [-8.2, 2.9, 20], turn: 1, size: [4, 2.4], cloth: 'wool_red', legs: true },
    ...([[-2.8, 14, 'sedan', 'tinta vermelha', 0], [2.8, 20.4, 'taxi', 'tinta amarela', 2], [2.6, 8, 'sedan', 'tinta azul', 2], [-2.8, 25.6, 'kombi', 'tinta branca', 0], [-2.4, 4.4, 'jipe', 'tinta verde', 1]] as const).map(([x, z, model, paint, turn]): Piece => ({ kind: 'car', at: [x, 0, z], model, paint, turn })),
    { kind: 'table', at: [-13, 0.06, 24.6], stools: true },
    { kind: 'bed', at: [17.8, UPPER_FLOOR, 7], cloth: 'wool_blue' },
    { kind: 'shelf', at: [13.6, UPPER_FLOOR, 14.3], turn: 2 },
    { kind: 'bench', at: [-7, 0, 16], turn: 3 },
    { kind: 'bench', at: [7, 0, 28], turn: 1 },
    { kind: 'prop', model: 'cone', at: [-0.9, 0, 30.6] },
    { kind: 'prop', model: 'cone', at: [1.2, 0, 31] },
    { kind: 'prop', model: 'barreira', at: [-3.6, 0, 30.2] },
    { kind: 'prop', model: 'cone', at: [4.8, 0, 12.4] },
    { kind: 'prop', model: 'sofa', at: [-20.8, 0, 24], turn: 3 },
    { kind: 'tree', at: [21.4, 0, 20], height: 4.6 },
    { kind: 'tree', at: [-8, 0, 33], height: 4.4 },
    { kind: 'bench', at: [21, 0, 4], turn: 1 },
    { kind: 'payphone', at: [-7.4, 0, 7], turn: 1 },
    ...at('lamp', [-6.6, 11.4], [6.6, 17.4], [-6.6, 29], [6.8, 3]),
    ...at('barrel', [7.6, 20], [-8, 15.4], [21.6, 17], [-21.6, 16], [8, 31.6]),
    ...crates([-21.4, 29.6, 1.3], [8.2, 22.4, 1.1], [-8.6, 4, 1.2], [21.6, 31, 1.3]),
    { kind: 'tree', at: [-19.6, 0, 32], height: 5 },
    block([-20.6, 0, 3], [4, 1.2, 0.6], 'brick_red'),
  ],
  snacks: [
    { kind: 'sanduíche', at: [13, 0.06, 10] },
    { kind: 'café', at: [-15.4, 3.7, 9.4] },
    { kind: 'café', at: [-13, 0.06, 20] },
    { kind: 'sanduíche', at: [37, 0, 29.5] },
    { kind: 'café', at: [-42, 0, 5.5] },
  ],
  scenery: [
    ...ring(38, 68, 58, ([x, , z], i): Piece => ({ kind: 'building', at: [x, 0, z], size: [9, 12 + ((i * 7) % 6) * 4, 9], material: (['brick_red', 'plaster', 'stone'] as const)[i % 3] })),
  ],
});
