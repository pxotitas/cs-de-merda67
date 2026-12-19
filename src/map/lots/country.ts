import type { Piece } from '../../pieces';
import type { SolidMaterial } from '../../render/materials';
import { block, crates } from '../build';
import { house, type House } from '../buildings';
import type { Lot } from './index';

type Look = Pick<House, 'wall' | 'trim' | 'floor' | 'roofing' | 'roof'> & { arch?: boolean };

/** Casinha de duas portas, com mesa dentro. */
export const cottage = ({ arch = false, ...look }: Look): Lot => (x, z) => [
  ...house({ at: [x, z], size: [8, 7.4], north: arch ? 'arch' : 'door', south: arch ? 'arch' : 'door', east: 'window', ...look }),
  { kind: 'table', at: [x + 2.2, 0.06, z + 1], stools: true },
  { kind: 'shelf', at: [x - 3.4, 0.06, z], turn: 3 },
];

/** Arvoredo com pedra pra se esconder. */
export const grove = (model: 'pinheiro' | 'pinheiro-torto' | null): Lot => (x, z) => [
  ...[[-3.4, 2.8, 5.6], [3, 3.6, 6.2], [2.6, -3.2, 5.2], [-2.6, -3.6, 6]].map(([dx, dz, height]): Piece =>
    model ? { kind: 'prop', model, at: [x + dx, 0, z + dz], scale: height / 5 } : { kind: 'tree', at: [x + dx, 0, z + dz], height }),
  { kind: 'rock', at: [x, 0, z + 0.4], size: [2.8, 1.8, 2.2] },
  { kind: 'rock', at: [x + 4, 0, z], size: [1.6, 1.1, 1.6] },
  ...crates([x - 4, z - 0.4, 1.2]),
];

/** Ruína: arco, pedaço de muro e coluna quebrada. */
export const ruin = (material: SolidMaterial): Lot => (x, z) => [
  { kind: 'opening', at: [x - 0.6, 0, z + 3], size: [7, 4, 0.9], hole: { width: 2.6, height: 2.9, round: true }, material, cap: true },
  block([x - 4, 0, z - 0.6], [0.9, 2.4, 4.4], material, 0.15),
  { kind: 'column', at: [x + 3.6, 0, z + 0.4], height: 3.4, material: 'stone' },
  { kind: 'column', at: [x + 3.6, 0, z - 3.4], height: 1.9, material: 'stone', broken: true },
  { kind: 'column', at: [x - 0.6, 0, z - 3.4], height: 2.3, material: 'stone', broken: true },
  { kind: 'sandbags', at: [x + 1, 0, z - 0.6], length: 2.5 },
];

/** Acampamento de quem veio cercar o castelo. */
export const camp: Lot = (x, z) => [
  { kind: 'stall', at: [x - 2.4, 0, z + 3.4], width: 4, cloth: 'wool_blue' },
  { kind: 'hay', at: [x + 3, 0, z + 3.2] },
  { kind: 'prop', model: 'fogueira', at: [x, 0, z - 0.2] },
  { kind: 'bench', at: [x, 0, z - 2] , turn: 2 },
  { kind: 'cart', at: [x - 3.6, 0, z - 2], load: 'hay' },
  { kind: 'barrel', at: [x + 3.6, 0, z - 3] },
  ...crates([x + 3.8, z - 0.6, 1.2]),
];

export const siege: Lot = (x, z) => [
  { kind: 'prop', model: 'catapulta', at: [x - 3, 0, z + 1.4] },
  { kind: 'prop', model: 'balista', at: [x + 2.8, 0, z - 2.4] },
  { kind: 'cannon', at: [x + 2.8, 0, z + 2.6] },
  { kind: 'sandbags', at: [x - 2.6, 0, z - 3], length: 3.1 },
  { kind: 'flag', at: [x, 0, z + 4], cloth: 'wool_blue', height: 5 },
  { kind: 'barrel', at: [x, 0, z] },
];

export const keep: Lot = (x, z) => [
  { kind: 'tower', at: [x, 0, z + 1], height: 7 },
  block([x - 3.6, 0, z + 1], [3, 1.4, 0.9], 'stone_bricks_mossy', 0.1),
  block([x + 3.6, 0, z + 1], [3, 1.4, 0.9], 'stone_bricks_mossy', 0.1),
  { kind: 'tree', at: [x - 3.4, 0, z - 3], height: 5 },
  { kind: 'bush', at: [x + 3.4, 0, z - 3], size: 1.1 },
  ...crates([x + 0.6, z - 3.4, 1.3]),
];

const TOMBS = [-3.4, 0, 3.4].flatMap((dx) => [-2.8, 0, 2.8].map((dz) => [dx, dz] as const));
export const tombRows: Lot = (x, z) => [
  ...TOMBS.map(([dx, dz]): Piece => ({ kind: 'tomb', at: [x + dx, 0, z + dz] })),
  { kind: 'fence', at: [x, 0, z + 4.6], length: 7 },
  { kind: 'prop', model: 'abobora', at: [x + 1.7, 0, z + 1.2] },
  { kind: 'coffin', at: [x - 1.7, 0, z - 1.4] },
];

export const crypt: Lot = (x, z) => [
  ...house({ at: [x, z + 1], size: [6.4, 6.4], height: 3.2, wall: 'stone_bricks', trim: 'stone', floor: 'stone', north: 'arch', south: 'arch', roof: 'flat' }),
  { kind: 'coffin', at: [x + 1.9, 0.06, z + 1] },
  { kind: 'prop', model: 'obelisco', at: [x - 4, 0, z - 3.8] },
  { kind: 'prop', model: 'abobora', at: [x + 3.8, 0, z - 3.6] },
  { kind: 'lamp', at: [x + 1.6, 0, z - 4] },
];

/** Forte de neve: paredinhas em zigue-zague. */
export const snowFort: Lot = (x, z) => [
  block([x - 2.6, 0, z + 2.6], [4, 1.5, 0.9], 'snow', 0.12),
  block([x + 2.8, 0, z + 0.6], [0.9, 1.8, 4], 'snow', 0.12),
  block([x - 1, 0, z - 2.4], [4.4, 1.2, 0.9], 'snow', 0.12),
  { kind: 'snowman', at: [x - 3.6, 0, z] },
  { kind: 'snowman', at: [x + 3.6, 0, z - 3.4] },
  { kind: 'prop', model: 'presente', at: [x, 0, z + 0.4] },
  ...crates([x + 0.6, z + 4, 1.2]),
];

export const reindeer: Lot = (x, z) => [
  { kind: 'prop', model: 'treno', at: [x, 0, z + 1] },
  { kind: 'prop', model: 'rena', at: [x - 1.4, 0, z - 2] },
  { kind: 'prop', model: 'rena', at: [x + 1.4, 0, z - 2] },
  { kind: 'fence', at: [x, 0, z + 4], length: 7 },
  { kind: 'fence', at: [x - 4.4, 0, z], turn: 1, length: 5 },
  { kind: 'cart', at: [x + 3.8, 0, z + 1.6], load: 'snow' },
  { kind: 'prop', model: 'fogueira', at: [x - 2.6, 0, z + 2.2] },
];
