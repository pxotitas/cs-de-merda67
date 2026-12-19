import type { Piece } from '../../pieces';
import type { SolidMaterial } from '../../render/materials';
import { crates } from '../build';
import type { Lot } from './index';

export const sunbathers = (a: SolidMaterial, b: SolidMaterial): Lot => (x, z) => [
  ...([[-3, 2.6, a], [2, 3, b], [3, -2.6, a], [-2.4, -2.8, b]] as const).map(([dx, dz, cloth]): Piece => ({ kind: 'parasol', at: [x + dx, 0, z + dz], cloth })),
  { kind: 'rock', at: [x, 0, z], size: [2, 1.3, 1.8] },
  ...crates([x - 4.2, z, 1.1]),
];

export const kiosk = (cloth: SolidMaterial): Lot => (x, z) => [
  { kind: 'stall', at: [x, 0, z + 2], width: 5, cloth },
  { kind: 'table', at: [x - 2.8, 0, z - 1.6], stools: true },
  { kind: 'table', at: [x + 2.8, 0, z - 1.6], stools: true },
  { kind: 'palm', at: [x - 4, 0, z + 3.6], height: 5.8 },
  { kind: 'palm', at: [x + 4, 0, z + 3.8], height: 6.4 },
  { kind: 'barrel', at: [x, 0, z - 4] },
];

export const boats: Lot = (x, z) => [
  { kind: 'prop', model: 'barco', at: [x - 3, 0, z + 1.4] },
  { kind: 'prop', model: 'barco', at: [x + 0.6, 0, z + 2.6], turn: 1 },
  { kind: 'prop', model: 'bau', at: [x + 3.6, 0, z] },
  { kind: 'prop', model: 'boia', at: [x + 3.4, 0, z - 3.4] },
  { kind: 'rock', at: [x - 2, 0, z - 3], size: [2.6, 1.7, 2.2] },
  { kind: 'fence', at: [x, 0, z + 4.6], length: 6 },
];

/** Quadra de vôlei com a rede no meio. */
export const volleyball: Lot = (x, z) => [
  { kind: 'fence', at: [x, 0, z], length: 8 },
  ...[-4.4, 4.4].map((dz): Piece => ({ kind: 'floor', at: [x, 0, z + dz], size: [8, 0.16], material: 'wool_white', layer: 2 })),
  ...[-4, 4].map((dx): Piece => ({ kind: 'floor', at: [x + dx, 0, z], size: [0.16, 8.6], material: 'wool_white', layer: 2 })),
  { kind: 'bench', at: [x + 4.8, 0, z + 2.6], turn: 1 },
  ...crates([x - 2, z + 2.4, 1.3], [x + 2, z - 2.6, 1.3]),
];

/** Posto de salva-vidas em cima do deque. */
export const lifeguard: Lot = (x, z) => [
  { kind: 'deck', at: [x, 0, z + 2], size: [6, 1.6, 4] },
  { kind: 'stairs', at: [x - 1, 0, z - 1.7], turn: 2, size: [2.4, 1.6, 3.4], material: 'oak_planks' },
  { kind: 'sandbags', at: [x + 1.2, 1.6, z + 0.6], length: 2.5 },
  { kind: 'flag', at: [x + 2.4, 1.6, z + 3.4], cloth: 'wool_red', height: 3.4 },
  { kind: 'palm', at: [x - 4.2, 0, z + 2], height: 6 },
  { kind: 'barrel', at: [x + 3.6, 0, z - 2.4] },
];
