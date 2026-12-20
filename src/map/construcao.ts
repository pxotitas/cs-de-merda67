import type { Piece } from '../pieces';
import type { SolidMaterial } from '../render/materials';
import { AIR, at, block, crates, plan, ring } from './build';

const X = 46;
const Z = 40;
const WALL = 0.4;
const SLAB = 0.3;

type Span = readonly [from: number, to: number];
/** Pedaços de parede ao longo de x ou de z, deixando os vãos abertos. */
const along = (axis: 'x' | 'z', fixed: number, spans: readonly Span[], y: number, height: number, material: SolidMaterial): Piece[] =>
  spans.map(([from, to]) => {
    const [middle, length] = [(from + to) / 2, to - from];
    return axis === 'x' ? block([middle, y, fixed], [length, height, WALL], material, 0) : block([fixed, y, middle], [WALL, height, length], material, 0);
  });

/** Prédio vazio de dois andares, com vão de garagem, janelão sem vidro e laje pra subir. */
const FIRST = 4.2;
const SECOND = FIRST + SLAB;
const TOP = SECOND + 4;
const [WEST, EAST, NORTH, SOUTH] = [-36, -8, -11, 11];
const office = (): Piece[] => {
  const white: SolidMaterial = 'plaster';
  const edges = { north: NORTH + WALL / 2, south: SOUTH - WALL / 2, west: WEST + WALL / 2, east: EAST - WALL / 2 };
  const inside: Span = [NORTH + WALL, SOUTH - WALL];
  const sill = 0.9;
  const pillars = (axis: 'x' | 'z', fixed: number, [from, to]: Span, count: number): Piece[] =>
    Array.from({ length: count }, (_, i) => {
      const place = from + 0.3 + ((to - from - 0.6) * i) / (count - 1);
      return axis === 'x' ? block([place, SECOND + sill, fixed], [0.6, 4 - sill - 0.8, WALL], white, 0) : block([fixed, SECOND + sill, place], [WALL, 4 - sill - 0.8, 0.6], white, 0);
    });
  return [
    block([(WEST + EAST) / 2, 0, (NORTH + SOUTH) / 2], [EAST - WEST - WALL * 2, 0.06, SOUTH - NORTH - WALL * 2], 'stone', 0),
    // Térreo: garagem no sul, duas portas no norte e uma de cada lado.
    ...along('x', edges.south, [[WEST, -28], [-16, EAST]], 0, FIRST, white),
    ...along('x', edges.south, [[-28, -16]], 3.2, FIRST - 3.2, white),
    ...along('x', edges.north, [[WEST, -32], [-29, -15], [-12, EAST]], 0, FIRST, white),
    ...along('x', edges.north, [[-32, -29], [-15, -12]], 2.7, FIRST - 2.7, white),
    ...along('z', edges.west, [[inside[0], -2], [1, inside[1]]], 0, FIRST, white),
    ...along('z', edges.west, [[-2, 1]], 2.7, FIRST - 2.7, white),
    ...along('z', edges.east, [[inside[0], 1], [5, inside[1]]], 0, FIRST, white),
    ...along('z', edges.east, [[1, 5]], 2.7, FIRST - 2.7, white),
    ...[-27, -18].flatMap((x) => [-4, 4].map((z) => block([x, 0.06, z], [0.8, FIRST - 0.06, 0.8], 'stone', 0))),
    // Escada na parede do oeste, com o buraco na laje em cima dela.
    { kind: 'stairs', at: [-33.9, 0.06, 3], size: [3, SECOND - 0.06, 8], material: 'stone' },
    block([(-32.4 + EAST) / 2, FIRST, 0], [EAST + 32.4, SLAB, SOUTH - NORTH], 'stone', 0),
    block([(WEST - 32.4) / 2, FIRST, (NORTH - 1) / 2], [-32.4 - WEST, SLAB, -1 - NORTH], 'stone', 0),
    block([(WEST - 32.4) / 2, FIRST, (SOUTH + 7) / 2], [-32.4 - WEST, SLAB, SOUTH - 7], 'stone', 0),
    block([WEST + WALL / 2, FIRST, 3], [WALL, SLAB, 8], 'stone', 0),
    block([-32.25, SECOND, 3], [0.3, 1, 8], white, 0),
    // Andar de cima: mureta, pilares e a viga, com o resto aberto.
    ...along('x', edges.south, [[WEST, EAST]], SECOND, sill, white),
    ...along('x', edges.north, [[WEST, EAST]], SECOND, sill, white),
    ...along('z', edges.west, [inside], SECOND, sill, white),
    ...along('z', edges.east, [inside], SECOND, sill, white),
    ...pillars('x', edges.south, [WEST, EAST], 7),
    ...pillars('x', edges.north, [WEST, EAST], 7),
    ...pillars('z', edges.west, inside, 5),
    ...pillars('z', edges.east, inside, 5),
    ...[[edges.south, 'x'], [edges.north, 'x'], [edges.west, 'z'], [edges.east, 'z']].flatMap(([fixed, axis]) =>
      along(axis as 'x' | 'z', fixed as number, [axis === 'x' ? [WEST, EAST] : inside], TOP - 0.8, 0.8, white)),
    ...[-27, -18].map((x) => block([x, SECOND, 0], [0.8, 4, 0.8], 'stone', 0)),
    // Segunda escada, pra laje, no canto do leste.
    { kind: 'stairs', at: [-10.1, SECOND, -2], turn: 2, size: [2.6, 4 + SLAB, 8], material: 'stone' },
    block([(WEST - 11.4) / 2, TOP, 0], [-11.4 - WEST, SLAB, SOUTH - NORTH], 'stone', 0),
    block([(EAST - 11.4) / 2, TOP, (2 + SOUTH) / 2], [EAST + 11.4, SLAB, SOUTH - 2], 'stone', 0),
    block([(EAST - 11.4) / 2, TOP, (NORTH - 6) / 2], [EAST + 11.4, SLAB, -6 - NORTH], 'stone', 0),
    block([EAST - WALL / 2, TOP, -2], [WALL, SLAB, 8], 'stone', 0),
    { kind: 'ring', at: [(WEST + EAST) / 2, TOP + SLAB, 0], size: [EAST - WEST, 0.8, SOUTH - NORTH], thick: 0.3, material: white },
    block([-22, TOP + SLAB, -5], [5, 2.6, 4], 'metal', 0.03),
  ];
};

/** Caixote preto sem janela. Lá dentro só tem uma luz, e quem chegou antes. */
const DARK = { x: 25, z: -13, w: 20, d: 14, h: 4.4 };
const darkRoom = (): Piece[] => {
  const { x, z, w, d, h } = DARK;
  const wall: SolidMaterial = 'gun_dark';
  const [w0, w1, d0, d1] = [x - w / 2, x + w / 2, z - d / 2, z + d / 2];
  return [
    block([x, 0, z], [w - WALL * 2, 0.06, d - WALL * 2], wall, 0),
    ...along('x', d1 - WALL / 2, [[w0, x - 1.6], [x + 1.6, w1]], 0, h, wall),
    ...along('x', d1 - WALL / 2, [[x - 1.6, x + 1.6]], 2.8, h - 2.8, wall),
    ...along('x', d0 + WALL / 2, [[w0, w1 - 5], [w1 - 2, w1]], 0, h, wall),
    ...along('x', d0 + WALL / 2, [[w1 - 5, w1 - 2]], 2.8, h - 2.8, wall),
    ...along('z', w0 + WALL / 2, [[d0 + WALL, d1 - WALL]], 0, h, wall),
    ...along('z', w1 - WALL / 2, [[d0 + WALL, d1 - WALL]], 0, h, wall),
    // Biombos: de nenhuma porta dá pra ver o fundo.
    block([x, 0.06, d1 - 4], [7, h - 0.06, WALL], wall, 0),
    block([w1 - 6.4, 0.06, d0 + 3], [WALL, h - 0.06, 5], wall, 0),
    block([x, h, z], [w, SLAB, d], wall, 0),
    { kind: 'floor', at: [w0 + 4, h - 0.02, z - 2], size: [1.8, 1], material: 'lamp_panel' },
  ];
};

/** Torre de concreto com a escada dando a volta por fora. */
const TOWER = { x: 28, z: 13, half: 2.5, step: 2.25 };
const tower = (): Piece[] => {
  const { x, z, half, step } = TOWER;
  const out = half + 0.95;
  const height = step * 4;
  return [
    block([x, 0, z], [half * 2, height, half * 2], 'stone', 0),
    { kind: 'stairs', at: [x + out, 0, z], size: [1.9, step, half * 2], material: 'stone' },
    block([x + out, 0, z - out], [1.9, step, 1.9], 'stone', 0),
    { kind: 'stairs', at: [x, step, z - out], turn: 1, size: [1.9, step, half * 2], material: 'stone' },
    block([x - out, 0, z - out], [1.9, step * 2, 1.9], 'stone', 0),
    { kind: 'stairs', at: [x - out, step * 2, z], turn: 2, size: [1.9, step, half * 2], material: 'stone' },
    block([x - out, 0, z + out], [1.9, step * 3, 1.9], 'stone', 0),
    { kind: 'stairs', at: [x, step * 3, z + out], turn: 3, size: [1.9, step, half * 2], material: 'stone' },
    block([x + out, height - 0.35, z + out], [1.9, 0.35, 1.9], 'stone', 0),
    block([x, height, z - half + 0.15], [half * 2, 0.9, 0.3], 'metal', 0.02),
    block([x - half + 0.15, height, z + 0.15], [0.3, 0.9, half * 2 - 0.3], 'metal', 0.02),
  ];
};

/** Corredor de concreto com teto, pra atravessar o gramado sem ser visto de cima. */
const tunnel = (): Piece[] => [
  ...[-1.9, 1.9].flatMap((side) => along('z', 5 + side, [[-14, -5], [-2, 8]], 0, 2.8, 'stone')),
  block([5, 2.8, -3], [4.2, SLAB, 22], 'stone', 0),
  { kind: 'stairs', at: [8.2, 0, -10], size: [2.2, 3.1, 6], material: 'stone' },
  block([8.2, 0, -13.9], [2.2, 3.1, 1.8], 'stone', 0),
];

/** Quatro baias coloridas, uma de costas pra outra. */
const colorRoom = (x: number, z: number): Piece[] => [
  block([x, 0, z], [11, 0.06, 11], 'checker', 0),
  ...([['wool_red', -1, -1], ['plastic_yellow', 1, -1], ['wool_blue', -1, 1], ['leaves', 1, 1]] as const).flatMap(([material, sx, sz]) => [
    block([x + sx * 2.9, 0.06, z + sz * 0.2], [5.2, 3, 0.4], material, 0),
    block([x + sx * 0.2, 0.06, z + sz * 3], [0.4, 3, 5.2], material, 0),
  ]),
];

/** Laguinho raso com beirada. */
const pond = (x: number, z: number, w: number, d: number): Piece[] => [
  { kind: 'floor', at: [x, 0, z], size: [w, d], material: 'water' },
  { kind: 'ring', at: [x, 0, z], size: [w + 0.4, 0.35, d + 0.4], thick: 0.5, material: 'stone' },
];

export const construcao = plan({
  id: 'construcao',
  name: 'gm_construção',
  about: 'gramado, prédio vazio, sala escura e umas imagens passeando. se uma te viu, corre.',
  half: [X, Z],
  ground: 'grass_top',
  wall: { material: 'stone_bricks', height: 5 },
  air: { ...AIR.limpo, horizon: '#c9dcea', zenith: '#5b93cf', fog: [70, 190] },
  blue: [
    { kind: 'floor', at: [0, 0, 33], size: [15, 12], material: 'stone' },
    ...[[-38, 33], [-24, 36], [40, 34], [22, 36.4], [-43, 20]].map(([x, z], i): Piece => ({ kind: 'tree', at: [x, 0, z], height: 4.8 + (i % 3) * 0.6 })),
    ...crates([-9, 33.4, 1.4], [-7.4, 33.2, 1], [10, 30, 1.3], [17, 27, 1.5], [-30, 30, 1.2]),
    ...at('barrel', [11.8, 29.4], [12.6, 30.4], [11.6, 31], [-28.6, 29.4], [38, 24]),
    ...at('lamp', [-6, 28], [6, 28]),
    { kind: 'sandbags', at: [-4, 0, 24], length: 3.1 },
    { kind: 'sandbags', at: [14, 0, 23], length: 3.1 },
    { kind: 'car', at: [34, 0, 29], turn: 1, model: 'jipe', paint: 'tinta azul' },
    { kind: 'prop', model: 'cone', at: [30, 0, 31.4] },
    { kind: 'prop', model: 'barreira', at: [26, 0, 30] },
  ],
  center: [
    ...office(),
    ...darkRoom(),
    ...tower(),
    ...tunnel(),
    ...colorRoom(-18, 21),
    ...pond(16, 15.5, 9, 8),
    { kind: 'floor', at: [-22, 0, 14], size: [13, 6], material: 'asphalt' },
    { kind: 'floor', at: [-3, 0, 3], size: [9, 5], material: 'stone' },
    // Tralha que alguém largou.
    { kind: 'prop', model: 'sofa', at: [-22.5, 0.06, -8.6], turn: 2 },
    { kind: 'prop', model: 'privada', at: [-20, 0.06, -9.4], turn: 2 },
    { kind: 'table', at: [-30, 0.06, 7.4], stools: true },
    { kind: 'prop', model: 'boia', at: [15, 0, 14] },
    { kind: 'chair', at: [-14, SECOND, 7], turn: 1 },
    { kind: 'chair', at: [-25, SECOND, 8], turn: 2 },
    ...at('barrel', [-11, 6, 0.06], [-11.6, 7.2, 0.06], [33, -18, 0.06], [17.4, -17.6, 0.06]),
    ...crates([-12, -7, 1.2, 0.06], [-21.5, 8.6, 1.3, 0.06], [-30, -8, 1.1, SECOND], [32, -8.4, 1.2, 0.06], [3.8, 20, 1.3]),
    { kind: 'container', at: [-21, 0, -24], turn: 1, paint: 'wool_blue' },
    { kind: 'container', at: [-30, 0, -21], paint: 'metal' },
  ],
  haunted: true,
  patrol: [
    [0, 30], [-10, 26], [-28, 25], [-40, 22], [-40, 4], [-40, -16], [-30.5, -14], [-22, -17], [-13.5, -14], [-13.5, -6], [-22, 0], [-25, 7], [-22, 15], [-3, 16], [-3, 3], [-10.5, 3], [5, -3.5], [5, 10], [5, -16],
    [12, 0], [25, -3], [25, -8.5], [19, -8], [17, -13], [26, -17], [31.5, -12.4], [31.5, -22], [12, -24], [0, -30], [22, -32], [40, -28], [40, 0], [40, 20], [30, 24], [20, 22], [14, 8], [20, 4], [38, -14],
  ],
  snacks: [{ kind: 'café', at: [-2, 0, 30] }, { kind: 'sanduíche', at: [20, 0, 33.4] }, { kind: 'maçã', at: [-34, 0, 24] }],
  scenery: ring(26, 74, 68, ([x, , z], i): Piece => ({ kind: 'hill', at: [x, -1, z], size: [26, 7 + ((i * 5) % 4) * 2.5, 22] })),
});
