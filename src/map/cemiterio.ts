import type { Piece } from '../pieces';
import { AIR, at, block, crates, plan, ring } from './build';
import { house } from './buildings';
import { outskirts, WIDER } from './lots';
import { cottage, crypt, grove, ruin, tombRows } from './lots/country';

const graves = [4.4, 7.4, 10.4, 13.4].flatMap((z, row) => [-12, -9.4, -6.8, 8, 10.6].map((x, i) => [x + ((row * 3 + i) % 3) * 0.3, z] as const));

export const cemiterio = plan({
  id: 'cemiterio',
  name: 'cemitério',
  about: 'neblina baixa, caixão aberto e gente que não devia estar de pé.',
  half: [25 + WIDER, 31],
  ground: 'dirt',
  wall: { material: 'stone_bricks_mossy', height: 4.2 },
  air: AIR.sombrio,
  blue: [
    ...outskirts(25, [5.5, 15.5], [tombRows, crypt, grove('pinheiro-torto'), ruin('stone_bricks_mossy'), ruin('cobblestone_mossy'), tombRows, crypt, grove('pinheiro-torto')]),
    ...outskirts(25, [25], [cottage({ wall: 'stone_bricks_mossy', trim: 'stone', floor: 'stone', roof: 'gable', arch: true }), tombRows, tombRows, crypt]),
    ...at('tomb', ...graves),
    ...house({ at: [-17, 22], size: [9, 10], height: 4.4, wall: 'stone_bricks_mossy', trim: 'stone', floor: 'stone', north: 'arch', east: 'arch', south: 'window', roof: 'gable', rise: 3.4 }),
    ...house({ at: [18.4, 15], size: [7, 7], height: 3.2, wall: 'stone', trim: 'stone_bricks', floor: 'stone', west: 'door', north: 'door', roof: 'flat' }),
    { kind: 'bench', at: [-17, 0.06, 21.4] },
    { kind: 'bench', at: [-17, 0.06, 23.4] },
    { kind: 'coffin', at: [-19.8, 0.06, 19.8], turn: 0 },
    { kind: 'coffin', at: [19.4, 0.06, 15], turn: 0 },
    { kind: 'coffin', at: [2.6, 0, 12.6], turn: 1 },
    ...[[-22.6, 10, 6.4], [13.4, 24, 6], [22.6, 5, 6.6], [4.4, 20.4, 5.4], [-5.6, 24, 5.8]].map(([x, z, height]): Piece => ({ kind: 'prop', model: 'pinheiro-torto', at: [x, 0, z], scale: height / 5 })),
    { kind: 'fence', at: [-9.4, 0, 16], length: 8 },
    { kind: 'fence', at: [10, 0, 16.4], length: 6 },
    { kind: 'column', at: [-3, 0, 17.6], height: 3.2, material: 'stone', broken: true },
    { kind: 'column', at: [3, 0, 17.6], height: 2.2, material: 'stone', broken: true },
    block([20.4, 0, 24.6], [4, 1.4, 0.7], 'stone_bricks_mossy', 0.15),
    block([-21, 0, 4.4], [4, 1.4, 0.7], 'stone_bricks_mossy', 0.15),
    { kind: 'floor', at: [0, 0, 15], size: [3.4, 28], material: 'cobblestone' },
    { kind: 'plants', at: [0, 0, 14], area: [44, 24], count: 40, material: 'grass' },
    { kind: 'plants', at: [-14, 0, 8], area: [16, 10], count: 12, material: 'mushroom_red' },
    { kind: 'prop', model: 'obelisco', at: [10.4, 0, 26] },
    { kind: 'prop', model: 'abobora', at: [-11.4, 0, 17.6] },
    { kind: 'prop', model: 'abobora', at: [3.4, 0, 3.4] },
    { kind: 'prop', model: 'abobora', at: [20.4, 0, 11] },
    { kind: 'prop', model: 'abobora', at: [6.6, 0, 24.4], turn: 1 },
    ...at('lamp', [-2.4, 22.6], [2.4, 9], [14, 11]),
    ...at('barrel', [-11.4, 20], [14.4, 19], [22.4, 9.6], [-3.6, 3]),
    ...crates([-11.6, 26, 1.2], [9.4, 21, 1.2], [15.6, 3, 1.2]),
  ],
  center: [{ kind: 'well', at: [0, 0, 0], stone: 'cobblestone_mossy' }],
  snacks: [
    { kind: 'abóbora', at: [-14.6, 0.06, 24.6] },
    { kind: 'maçã', at: [17, 0.06, 13.4] },
    { kind: 'maçã', at: [-22, 0, 14] },
    { kind: 'abóbora', at: [32, 0, 7.5] },
    { kind: 'abóbora', at: [-32, 0, 18.5] },
  ],
  scenery: ring(42, 62, 48, (spot, i): Piece => ({ kind: 'tree', at: spot, height: 8 + ((i * 7) % 5), simple: true })),
});
