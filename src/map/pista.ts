import type { Piece } from '../pieces';
import type { TrackPoint } from '../sim/track';
import { AIR, at, block, crates, plan, ring } from './build';
import { house } from './buildings';

/** Meia volta. A outra metade é a mesma girada 180°. */
const HALF_LAP: readonly TrackPoint[] = [[27, -14], [27, 12], [16, 33], [-4, 25], [-27, 14]].map(([x, z]) => [x, z] as const);
const LAP: readonly TrackPoint[] = [...HALF_LAP.slice(0, 4), ...HALF_LAP.slice(0, 4).map(([x, z]): TrackPoint => [-x, -z])];

const tires = (x: number, z: number, length: number, turn: 0 | 1 = 0): Piece[] => [
  { kind: 'block', at: [x, 0, z], turn, size: [length, 0.45, 0.8], material: 'gun_dark', cut: 0.12 },
  { kind: 'block', at: [x, 0.45, z], turn, size: [length, 0.45, 0.8], material: 'wool_white', cut: 0.12 },
];

/** Arquibancada de três degraus, de costas pro muro do leste. */
const stand = (z: number, length: number): Piece[] => [0, 1, 2].map((i) => block([33.2 + i * 0.9, 0, z], [0.9, 0.5 + i * 0.5, length], i % 2 ? 'plastic_yellow' : 'stone', 0.02));

export const pista = plan({
  id: 'pista',
  name: 'autódromo',
  about: 'oito carros com a chave no contato e nenhuma regra de trânsito.',
  half: [36, 48],
  ground: 'grass_top',
  wall: { material: 'stone', height: 5 },
  air: AIR.limpo,
  blue: [
    // Boxes: garagens abertas pros dois lados, no miolo da pista.
    ...house({ at: [8, 10.5], size: [10, 7], wall: 'plaster', trim: 'plastic_yellow', floor: 'stone', north: 'arch', south: 'arch', east: 'door', roof: 'flat' }),
    { kind: 'stairs', at: [2, 0, 11.1], size: [1.6, 3.7, 5.4], material: 'stone' },
    block([2, 0, 7.7], [1.6, 3.7, 1.4], 'stone', 0),
    { kind: 'table', at: [10.6, 0.06, 10.6] },
    { kind: 'shelf', at: [5.4, 0.06, 13.3], turn: 2 },
    { kind: 'container', at: [-10, 0, 11], turn: 1, paint: 'plastic_orange' },
    { kind: 'container', at: [-15.4, 0, 5], paint: 'plastic_blue' },
    { kind: 'car', at: [27, 0, 4], model: 'sedan', paint: 'tinta vermelha' },
    { kind: 'car', at: [23.6, 0, 11], model: 'taxi', paint: 'tinta amarela' },
    { kind: 'car', at: [-13, 0, 22], turn: 1, model: 'jipe', paint: 'tinta verde' },
    { kind: 'car', at: [-6, 0, 33.6], turn: 3, model: 'kombi', paint: 'tinta azul' },
    ...stand(20, 12),
    ...stand(-2, 9),
    ...tires(6, 21.4, 5),
    ...tires(-19.4, 15, 4, 1),
    ...tires(20.4, 24, 4, 1),
    ...tires(-24, 28, 6),
    ...tires(27.6, 33.4, 4.5, 1),
    ...tires(0, 39.8, 4),
    { kind: 'sandbags', at: [-8, 0, 39], length: 3.1 },
    { kind: 'sandbags', at: [9, 0, 39], length: 3.1 },
    { kind: 'sandbags', at: [1.6, 0, 18], length: 2.5, rows: 3 },
    ...at('barrel', [12.4, 15.6], [-6.4, 14.6], [-20.8, 23], [30.6, 27], [-31, 34]),
    ...crates([-2.6, 11, 1.2], [-31, 10, 1.4], [-29.6, 10.3], [15.6, 18.6, 1.2], [-17, 40, 1.4], [18, 41, 1.3]),
    ...([[21.8, 2], [21.8, 17], [-22.4, 22], [4, 30.4], [-9, 29.6]] as const).map(([x, z]): Piece => ({ kind: 'prop', model: 'cone', at: [x, 0, z] })),
    ...([[-33.6, 8.6], [-33.6, 19], [33.4, 38]] as const).map(([x, z], i): Piece => ({ kind: 'flag', at: [x, 0, z], cloth: i % 2 ? 'plastic_yellow' : 'wool_blue', height: 6 })),
    { kind: 'stall', at: [-28, 0, 41], width: 4, cloth: 'plastic_yellow' },
    { kind: 'bench', at: [-33.8, 0, 27], turn: 3 },
    { kind: 'tree', at: [30.4, 0, 43], height: 5 },
    { kind: 'bush', at: [-15, 0, 29], size: 1.1 },
    { kind: 'hay', at: [12.6, 0, 37] },
  ],
  center: [
    {
      kind: 'track',
      at: [0, 0.03, 0],
      flat: true,
      plan: { points: LAP, width: 9, shoulder: 0, walled: false },
      look: { road: 'asphalt', shoulder: 'asphalt', curbs: ['wool_red', 'wool_white'], wall: 'stone', wallHeight: 0, skirt: 'stone' },
    },
    { kind: 'tower', at: [0, 0, 0], height: 8 },
  ],
  snacks: [
    { kind: 'coxinha', at: [10.6, 0.9, 10.6] },
    { kind: 'guaraná', at: [-28, 0.95, 40.4] },
    { kind: 'sanduíche', at: [35, 1.5, 20] },
  ],
  scenery: ring(26, 56, 68, ([x, , z], i): Piece => (i % 3 ? { kind: 'tree', at: [x, 0, z], height: 7 + (i % 4), simple: true } : { kind: 'hill', at: [x * 1.5, 0, z * 1.5], size: [40, 12 + (i % 5) * 3, 34] })),
});
