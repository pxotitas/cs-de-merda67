import type { Piece } from '../pieces';
import { AIR, at, block, crates, plan, ROOF, sea, terrace } from './build';

const X = 15;
const Z = 36;

export const navio = plan({
  id: 'navio',
  name: 'navio',
  about: 'cargueiro em alto-mar. quem pisa fora da grade vira comida de peixe.',
  half: [X, Z],
  ground: null,
  air: AIR.mar,
  screen: { at: [0, 0.2, Z - 0.6] },
  blue: [
    ...[X - 0.9, -X + 0.9].flatMap((x) => [4.5, 14.5, 24.5].map((z): Piece => ({ kind: 'fence', at: [x, 0, z], turn: 1, length: 7 }))),
    block([0, 0, Z - 0.3], [2 * X, 3.6, 0.5], 'metal'),
    ...terrace({ at: [-1, 23], size: [9, 7.5], wall: 'plaster', trim: 'metal', floor: 'oak_planks', north: 'door', south: 'door', west: 'window' }, 1, 'metal'),
    { kind: 'column', at: [-1, ROOF, 24.6], height: 4.6, material: 'wool_red' },
    { kind: 'flag', at: [2, ROOF, 20.4], cloth: 'wool_blue', height: 4 },
    { kind: 'container', at: [-10.6, 0, 11], paint: 'wool_blue' },
    { kind: 'container', at: [-10.6, 2.5, 11.6], paint: 'plastic_orange' },
    { kind: 'container', at: [4, 0, 12.6], turn: 1, paint: 'wool_red' },
    { kind: 'container', at: [10.8, 0, 20], paint: 'plastic_yellow' },
    { kind: 'container', at: [1.6, 0, 3.8], turn: 1, paint: 'leaves' },
    ...crates([-3.4, 11.4, 1.3], [-3.2, 10, 1], [11, 7.4, 1.3], [11, 7.4, 1, 1.3], [-11.6, 25.6, 1.2], [7, 29.4, 1.2], [-7.6, 4.6, 1.1]),
    ...at('barrel', [-5, 14.6], [8.6, 14.8], [12.4, 27.4], [-12.2, 19.4], [9.2, 2.6]),
    { kind: 'prop', model: 'bau', at: [-12.4, 0, 29.6], turn: 3 },
    { kind: 'prop', model: 'barco', at: [12.4, 0, 32.4] },
    { kind: 'prop', model: 'boia', at: [5.4, 0, 17.4] },
    { kind: 'cannon', at: [11.6, 0, 11.4], turn: 3 },
    { kind: 'lamp', at: [6.4, 0, 26.6] },
    { kind: 'lamp', at: [-7.4, 0, 17.6] },
  ],
  center: [
    block([0, -2.4, 0], [2 * X, 2.4, 2 * Z], 'oak_planks', 0.2),
    block([0, -6, 0], [2 * X - 3, 3.6, 2 * Z - 4], 'metal', 0.6),
  ],
  snacks: [
    { kind: 'peixe', at: [-1, 0.06, 23] },
    { kind: 'coco', at: [-12.6, 0, 3] },
    { kind: 'coco', at: [6.8, 0, 8.6] },
  ],
  posters: [
    { at: [-9, 1.2, Z - 0.6] },
    { at: [-6, 1.2, Z - 0.6] },
    { at: [6, 1.2, Z - 0.6] },
    { at: [9, 1.2, Z - 0.6] },
  ],
  scenery: sea(-8),
});
