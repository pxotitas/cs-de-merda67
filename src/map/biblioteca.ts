import type { Piece } from '../pieces';
import { AIR, at, block, crates, plan } from './build';
import { outskirts, WIDER } from './lots';
import { aisles, nook, readingRoom } from './lots/library';

/** Onde acaba o salão antigo. As alas novas começam aqui. */
const HALL = 19;
const X = HALL + WIDER;
const Z = 27;
const CEILING = 7;
const UP = 3.2;

/** Estante alta dos dois lados, boa de se esconder atrás. */
const stack = (x: number, z: number, length: number): Piece[] => [
  block([x, 0, z], [0.9, 2.5, length], 'books', 0.01),
  block([x, 2.5, z], [1.05, 0.12, length + 0.15], 'dark_planks', 0.01),
];

export const biblioteca = plan({
  id: 'biblioteca',
  name: 'biblioteca',
  about: 'silêncio, por favor. corredores de estante e uma galeria em cima.',
  half: [X, Z],
  ground: 'oak_planks',
  wall: { material: 'dark_planks', height: CEILING },
  air: { ...AIR.quente, ambient: '#fff0dc', fog: [40, 110], boost: 2 },
  indoor: true,
  blue: [
    ...outskirts(HALL, [6.5, 16], [aisles, nook, readingRoom, aisles, nook, aisles, aisles, readingRoom]),
    block([0, CEILING, Z / 2], [2 * X + 2, 0.5, Z + 1], 'plaster'),
    ...[-11, -7, 7, 11].flatMap((x) => [...stack(x, 14.6, 6), ...stack(x, 5.4, 5)]),
    // Galeria encostada na parede do leste.
    block([X - 2, UP, 13], [4, 0.25, 22], 'oak_planks'),
    ...[4, 10, 16, 23.84].map((z) => block([X - 3.9, 0, z], [0.3, UP, 0.3], 'dark_planks')),
    { kind: 'fence', at: [X - 3.9, UP + 0.25, 11], turn: 1, length: 12 },
    { kind: 'stairs', at: [X - 6.1, 0, 22.4], turn: 3, size: [2.4, UP + 0.25, 4.2], material: 'oak_planks' },
    { kind: 'rug', at: [0, 0, 11], size: [5, 14], cloth: 'wool_red' },
    { kind: 'table', at: [0, 0, 8], width: 2.6, stools: true },
    { kind: 'table', at: [0, 0, 15], width: 2.6, stools: true },
    { kind: 'bench', at: [-3.4, 0, 20], turn: 1 },
    { kind: 'shelf', at: [-13, 0, Z - 0.5], width: 2.4 },
    { kind: 'shelf', at: [-16, 0, Z - 0.5], width: 2.4 },
    { kind: 'sandbags', at: [X - 2.2, UP + 0.25, 4.4], length: 2.5 },
    ...at('lamp', [-4.4, 12], [4.4, 12], [-15.4, 8], [-15.4, 18]),
    ...at('barrel', [-9, 10], [9, 19.6], [-16.6, 13], [16.4, 8]),
    ...crates([-9.2, 20.4, 1.1], [5, 21, 1.2], [-15.6, 3, 1.2], [3.6, 3.4, 1]),
  ],
  center: [{ kind: 'column', at: [0, 0, 0], height: CEILING, material: 'plaster' }],
  snacks: [
    { kind: 'sanduíche', at: [X - 2, UP + 0.25, 15] },
    { kind: 'café', at: [0, 0.88, 8] },
    { kind: 'café', at: [-17, 0, 10.4] },
    { kind: 'café', at: [27, 0, 22.5] },
    { kind: 'sanduíche', at: [-36, 0, 11.5] },
  ],
});
