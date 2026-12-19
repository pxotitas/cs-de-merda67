import type { Piece } from '../../pieces';
import type { SolidMaterial } from '../../render/materials';
import { block, crates, ROOF, terrace } from '../build';
import { twoStoryHouse } from '../buildings';
import type { Lot } from './index';

/** Casa de laje com caixa d'água em cima. */
export const slabHouse = (wall: SolidMaterial, trim: SolidMaterial, tank = true): Lot => (x, z) => [
  ...terrace({ at: [x - 0.9, z], size: [7, 7], wall, trim, floor: 'oak_planks', north: 'door', south: 'door' }, 1),
  ...(tank ? [{ kind: 'waterTank', at: [x - 2.8, ROOF, z + 1.6] } as Piece] : []),
  { kind: 'table', at: [x - 2.6, 0.06, z - 0.4] },
  ...crates([x - 1, z + 1.4, 1.1, ROOF]),
];

export const townhouse = (wall: SolidMaterial, trim: SolidMaterial): Lot => (x, z) => [
  ...twoStoryHouse({ at: [x, z], size: [8.6, 8.6], wall, trim, floor: 'dark_planks', north: 'door', south: 'door', east: 'window', roof: 'flat' }),
  { kind: 'shelf', at: [x + 2.6, 0.06, z + 3.6], turn: 2 },
  { kind: 'table', at: [x + 1.6, 0.06, z - 0.6], stools: true },
];

/** Campinho de terra com dois gols. */
export const pitch: Lot = (x, z) => [
  { kind: 'floor', at: [x, 0, z], size: [9.4, 9.6], material: 'dirt' },
  { kind: 'goal', at: [x, 0, z + 3] },
  { kind: 'goal', at: [x, 0, z - 3], turn: 2 },
  ...[-4.6, 4.6].map((side): Piece => ({ kind: 'fence', at: [x + side, 0, z], turn: 1, length: 7 })),
  ...crates([x - 2.2, z, 1.2], [x + 1.6, z + 0.8, 1]),
];

/** Ferro-velho: contêiner, carro parado e tambor. */
export const junkyard = (paint: SolidMaterial): Lot => (x, z) => [
  { kind: 'container', at: [x - 3.2, 0, z - 1], paint },
  { kind: 'car', at: [x + 2.8, 0, z - 2.2], paint: 'tinta vermelha' },
  ...crates([x + 0.2, z + 3.2, 1.4], [x + 1.6, z + 3.4, 1.1], [x + 0.2, z + 3.2, 1, 1.4], [x - 3.4, z + 3.6, 1.2]),
  { kind: 'barrel', at: [x + 4.2, 0, z + 3.4] },
  { kind: 'barrel', at: [x, 0, z - 4] },
];

/** Feirinha com duas barracas viradas uma pra outra. */
export const market = (a: SolidMaterial, b: SolidMaterial): Lot => (x, z) => [
  { kind: 'stall', at: [x - 1.6, 0, z + 3.4], width: 4, cloth: a },
  { kind: 'stall', at: [x + 1.6, 0, z - 3.4], width: 4, cloth: b, turn: 2 },
  { kind: 'table', at: [x + 3.2, 0, z + 1], stools: true },
  { kind: 'bench', at: [x - 4, 0, z - 1], turn: 3 },
  { kind: 'pot', at: [x - 3.6, 0, z - 3.6] },
  ...crates([x + 3.8, z + 3.8, 1.1], [x - 0.4, z + 0.2, 1]),
];

/** Obra parada: parede pela metade, cone e barreira. */
export const buildingSite = (wall: SolidMaterial): Lot => (x, z) => [
  block([x - 3.8, 0, z], [0.4, 2.6, 7], wall, 0.01),
  block([x + 0.4, 0, z + 3.3], [6, 1.3, 0.4], wall, 0.01),
  block([x + 3.2, 0, z - 2.8], [0.5, 3, 0.5], 'stone', 0.01),
  block([x + 3.2, 0, z + 0.8], [0.5, 3, 0.5], 'stone', 0.01),
  block([x + 3.2, 3, z - 1], [0.9, 0.3, 4.6], 'stone', 0.01),
  { kind: 'prop', model: 'barreira', at: [x - 0.6, 0, z - 4.2] },
  { kind: 'prop', model: 'cone', at: [x + 1.2, 0, z - 4] },
  { kind: 'prop', model: 'cone', at: [x - 2.4, 0, z - 4.4] },
  { kind: 'sandbags', at: [x - 1.2, 0, z - 0.6], length: 2.5 },
  { kind: 'barrel', at: [x + 1.2, 0, z + 1.4] },
];

/** Estacionamento com vagas pintadas. */
export const parking: Lot = (x, z) => [
  { kind: 'floor', at: [x, 0, z], size: [10, 10], material: 'asphalt' },
  ...[-3, 0, 3].map((side): Piece => ({ kind: 'floor', at: [x + side, 0, z + 2.6], size: [0.14, 4.4], material: 'wool_white', layer: 3 })),
  { kind: 'car', at: [x - 1.5, 0, z + 2.6], model: 'jipe', paint: 'tinta verde' },
  { kind: 'car', at: [x + 1.6, 0, z + 2.6], model: 'taxi', turn: 2 },
  { kind: 'prop', model: 'cone', at: [x + 4, 0, z + 1.4] },
  { kind: 'prop', model: 'barreira', at: [x - 3.6, 0, z - 2.6], turn: 1 },
  { kind: 'lamp', at: [x + 4.2, 0, z - 4] },
  block([x + 0.8, 0, z - 2.8], [3.4, 1.1, 0.5], 'stone', 0.04),
];

export const square: Lot = (x, z) => [
  { kind: 'floor', at: [x, 0, z], size: [9, 9], material: 'cobblestone' },
  { kind: 'fountain', at: [x, 0, z] },
  ...[[-3.8, 3.8], [3.8, -3.8]].map(([dx, dz]): Piece => ({ kind: 'tree', at: [x + dx, 0, z + dz], height: 4.6 })),
  { kind: 'bench', at: [x + 3.8, 0, z + 1.2], turn: 1 },
  { kind: 'bench', at: [x - 3.8, 0, z - 1.2], turn: 3 },
  { kind: 'lamp', at: [x - 3.8, 0, z - 4] },
];
