import type { Piece } from '../pieces';
import type { SolidMaterial } from '../render/materials';
import { AIR, at, block, crates, plan, pond, ring, terrace } from './build';
import { house } from './buildings';
import { farPyramid, pyramid, PYRAMID_TOP, TOMB } from './pyramid';

const X = 48;
const Z = 44;
const INNER = 0.06;

const column = (x: number, z: number, height: number, broken = false): Piece => ({ kind: 'column', at: [x, 0, z], height, broken, material: 'sandstone' });

const obelisk = (x: number, z: number): Piece[] => [
  block([x, 0, z], [2, 0.5, 2], 'sandstone_bricks', 0.08),
  block([x, 0.5, z], [1.3, 5.5, 1.3], 'hieroglyphs', 0.06),
  { kind: 'capstone', at: [x, 6, z], size: [1.3, 1.1, 1.3], material: 'gold' },
];

/** Esfinge deitada, de costas pra pirâmide. O rosto é de carneiro, porque aqui é assim. */
const sphinx = (x: number, z: number): Piece[] => {
  const stone: SolidMaterial = 'sandstone';
  return [
    block([x, 0, z], [5, 0.5, 11], 'hieroglyphs', 0),
    block([x, 0.5, z - 1.2], [2.8, 2.1, 7], stone, 0.35),
    block([x, 0.5, z + 2.6], [2.4, 2.5, 1.4], stone, 0.3),
    ...[-1, 1].flatMap((side) => [
      block([x + side * 0.85, 0.5, z + 4], [0.8, 0.7, 2.6], stone, 0.15),
      block([x + side * 1.5, 0.5, z - 3], [0.6, 1.3, 2.6], stone, 0.25),
      // Pano do faraó caindo dos dois lados, com o chifre enrolado na frente.
      block([x + side * 1.05, 2.2, z + 2.3], [0.7, 2.6, 1.1], 'nemes', 0.12),
      block([x + side * 1.35, 3.5, z + 2.9], [0.5, 1.1, 1.1], 'clay', 0.28),
      block([x + side * 1.4, 3.2, z + 3.5], [0.4, 0.5, 0.6], 'clay', 0.14),
      block([x + side * 0.42, 4, z + 3.55], [0.3, 0.24, 0.1], 'gun_dark', 0),
    ]),
    block([x, 4.6, z + 2.3], [2.6, 0.55, 1.6], 'nemes', 0.16),
    block([x, 3, z + 2.7], [1.5, 1.7, 1.6], stone, 0.2),
    block([x, 3, z + 3.7], [0.9, 0.85, 0.8], stone, 0.18),
    block([x, 4.75, z + 3.15], [0.3, 0.6, 0.3], 'gold', 0.06),
    block([x, 2.2, z + 3.4], [0.35, 0.85, 0.35], 'gold', 0.06),
  ];
};

/** Templo de colunas: portal alto no oeste, pátio aberto no meio e laje nos dois lados. */
const TEMPLE = { west: 24, east: 44, north: 14, south: 34, height: 5, wall: 0.8, gate: [21.8, 26.2] as const };
const temple = (): Piece[] => {
  const { west, east, north, south, height, wall, gate } = TEMPLE;
  const brick: SolidMaterial = 'sandstone_bricks';
  const alongX = (z: number, from: number, to: number, y = 0, tall = height) => block([(from + to) / 2, y, z], [to - from, tall, wall], brick, 0);
  const alongZ = (x: number, from: number, to: number, y = 0, tall = height) => block([x, y, (from + to) / 2], [wall, tall, to - from], brick, 0);
  const width = east - west;
  const middle = (west + east) / 2;
  return [
    block([middle, 0, (north + south) / 2], [width - wall, INNER, south - north - wall], 'sandstone', 0),
    alongX(north, west, 32), alongX(north, 35, east), alongX(north, 32, 35, 3, height - 3),
    alongX(south, west, 28), alongX(south, 31, east), alongX(south, 28, 31, 3, height - 3),
    alongZ(west, north, gate[0]), alongZ(west, gate[1], south), alongZ(east, north, south),
    // As duas torres do portal, mais largas embaixo.
    ...[gate[0] - 1.6, gate[1] + 1.6].flatMap((z) => [block([west, 0, z], [2.4, 4, 3.2], 'hieroglyphs', 0), block([west, 4, z], [1.9, 3.4, 2.7], 'sandstone', 0.1), block([west, 7.4, z], [2.3, 0.4, 3.1], 'nemes', 0)]),
    block([west, 4, (gate[0] + gate[1]) / 2], [1.2, 1.4, gate[1] - gate[0]], 'hieroglyphs', 0),
    block([west - 0.65, 4.2, 24], [0.12, 1, 1], 'gold', 0),
    ...[[north, north + 6], [south - 6, south]].map(([from, to]) => block([middle, height, (from + to) / 2], [width + wall, 0.35, to - from + wall], 'sandstone', 0)),
    ...[28.5, 33.5, 38.5].flatMap((x) => [19.3, 28.7].map((z): Piece => ({ kind: 'column', at: [x, INNER, z], height: height - INNER, material: 'sandstone' }))),
    // Faixa pintada nas paredes de dentro, e um tapete até o altar.
    ...[north + 0.46, south - 0.46].map((z) => block([middle, 1.2, z], [width - wall * 2 - 8, 2, 0.12], 'hieroglyphs', 0)),
    block([east - 0.46, 1.2, 24], [0.12, 3, 12], 'hieroglyphs', 0),
    { kind: 'floor', at: [32.4, INNER, 24], size: [13, 2.4], material: 'wool_red' },
    // Altar no fundo.
    block([41.4, INNER, 24], [3.6, 0.45, 6], 'stone', 0),
    block([42, INNER + 0.45, 24], [1.2, 1, 2.4], 'gold', 0.08),
    { kind: 'pot', at: [42, INNER + 0.45, 21.7], size: 1.2 },
    { kind: 'pot', at: [42, INNER + 0.45, 26.3], size: 1.2 },
    // Escada pra laje, espremida entre o templo e o muro.
    { kind: 'stairs', at: [45.7, 0, 24.4], size: [2.4, height + 0.35, 8.4], material: 'sandstone' },
    block([45.7, 0, 18.7], [2.4, height + 0.35, 3], 'sandstone', 0),
    { kind: 'sandbags', at: [29, height + 0.35, 14.6], length: 2.5 },
  ];
};

const oasis = (): Piece[] => [
  ...pond(-35, 11, 11, 7),
  ...([[-42, 8, 6], [-42.4, 14.4, 5], [-33, 16.4, 5.6], [-27.6, 12.6, 6.2], [-28, 6, 5]] as const).map(([x, z, height]): Piece => ({ kind: 'palm', at: [x, 0, z], height })),
  { kind: 'rock', at: [-40.6, 0, 18], size: [2, 1.2, 1.7] },
  { kind: 'rock', at: [-25.4, 0, 9], size: [1.8, 1.1, 1.6] },
  { kind: 'cart', at: [-38.5, 0, 20.5], turn: 1, load: 'burlap' },
];

/** Vilarejo de barro, do lado do oásis. */
const village = (): Piece[] => [
  ...terrace({ at: [-25, 32], size: [8, 7], wall: 'plaster', floor: 'sandstone_bricks', north: 'door', south: 'window', west: 'door' }, 1, 'sandstone'),
  ...house({ at: [-39.5, 31], size: [8.4, 8], wall: 'sandstone', floor: 'sandstone_bricks', north: 'window', east: 'door', south: 'door', roof: 'flat' }),
  { kind: 'rug', at: [-25, INNER, 32], size: [3, 2.2], cloth: 'wool_red' },
  { kind: 'table', at: [-41, INNER, 33], width: 1.8, stools: true },
  { kind: 'awning', at: [-32.2, 3.4, 31.4], size: [4, 2.6], cloth: 'wool_blue', legs: true },
  { kind: 'stall', at: [-32, 0, 38.6], width: 3.5, cloth: 'wool_red' },
  { kind: 'stall', at: [-18, 0, 38], turn: 1, width: 3, cloth: 'burlap' },
  ...crates([-30.8, 25.8, 1.2], [-32.2, 25.6, 1], [-22, 25.9, 1.3]),
  { kind: 'pot', at: [-35, 0, 25.2] },
  { kind: 'pot', at: [-34, 0, 25.6], size: 0.8 },
  { kind: 'hay', at: [-45, 0, 37], turn: 3 },
];

/** Alameda do spawn até a porta da tumba. */
const avenue = (): Piece[] => [
  // Moldura da porta da tumba.
  ...[-1, 1].map((side) => block([TOMB.door + side * 2.3, 0, 15.5], [1.4, 3.4, 1], 'hieroglyphs', 0)),
  block([TOMB.door, 3.4, 15.4], [6.6, 0.7, 1.2], 'nemes', 0),
  block([TOMB.door, 4.1, 15.4], [1.4, 0.6, 0.8], 'gold', 0.08),
  { kind: 'floor', at: [TOMB.door, 0, 25.6], size: [4, 21], material: 'sandstone_bricks' },
  ...[20, 25, 30].flatMap((z, i) => [2, 8].map((x, side) => column(x, z, (i + side) % 3 === 1 ? 2 : 4.6, (i + side) % 3 === 1))),
  ...obelisk(-4, 36), ...obelisk(14, 36),
  ...sphinx(-11.5, 26),
  { kind: 'sandbags', at: [12, 0, 21], length: 3.1 },
  ...crates([16.4, 25.4, 1.4], [17.8, 25.2, 1], [16.5, 25.4, 0.9, 1.4], [-3, 18.4, 1.3], [19.6, 35.6, 1.4], [20.6, 13, 1.3]),
  ...at('barrel', [12.6, 29], [13.5, 29.6], [-19.6, 17]),
];

/** Escavação abandonada, do lado da escada da pirâmide. */
const dig = (): Piece[] => [
  column(30, 4, 2, true), column(35, 8, 4.4), column(40, 4, 1.6, true),
  { kind: 'car', at: [26.5, 0, 9.6], turn: 1, model: 'jipe', paint: 'tinta amarela' },
  { kind: 'rock', at: [44.4, 0, 9], size: [2.4, 1.5, 2] },
  { kind: 'rock', at: [32.4, 0, 2], size: [1.6, 1, 1.4] },
  { kind: 'sandbags', at: [24.5, 0, 4.2], length: 2.5 },
  ...crates([38, 10.4, 1.2], [39.3, 10.6, 1]),
  { kind: 'palm', at: [45.4, 0, 2.6], height: 5.6 },
  { kind: 'lamp', at: [21.6, 0, 8.6] },
];

/** Um sarcófago no meio da câmara, e tralha de faraó nos cantos. */
const tomb = (): Piece[] => [
  block([0, 0, 0], [5, 0.5, 3.4], 'stone', 0),
  block([0, 0.5, 0], [3, 1.1, 1.4], 'gold', 0.08),
  block([0, 1.6, 0], [3.2, 0.3, 1.6], 'nemes', 0.08),
  block([0, 0, 0], [TOMB.half * 2, INNER, TOMB.half * 2], 'sandstone_bricks', 0),
  ...[1, -1].flatMap((side): Piece[] => [
    block([side * (TOMB.half - 0.06), 1, 0], [0.12, 3, TOMB.half * 2], 'hieroglyphs', 0),
    block([side * -1.8, 1, side * (TOMB.half - 0.06)], [9.6, 3, 0.12], 'hieroglyphs', 0),
    ...[-4.4, 4.4].map((x): Piece => ({ kind: 'column', at: [side * x, INNER, side * 3.4], height: TOMB.height - INNER, material: 'sandstone' })),
    { kind: 'coffin', at: [side * -6.6, INNER, side * 6.6] },
    { kind: 'pot', at: [side * 7.2, INNER, side * 1.8], size: 1.2 },
    { kind: 'pot', at: [side * 7.1, INNER, side * 0.6], size: 0.8 },
    { kind: 'lamp', at: [side * -7.2, INNER, side * 2.6] },
    { kind: 'lamp', at: [side * 2.4, INNER, side * 7.2] },
    { kind: 'crate', at: [side * 7, INNER, side * 6.9], size: 1.3 },
  ]),
];

const summit = (): Piece[] => [
  block([0, PYRAMID_TOP, 0], [2.4, 1, 2.4], 'hieroglyphs', 0),
  { kind: 'capstone', at: [0, PYRAMID_TOP + 1, 0], size: [2.4, 1.9, 2.4], material: 'gold' },
];

export const egito = plan({
  id: 'egito',
  name: 'egito',
  about: 'pirâmide com tumba, templo, esfinge de carneiro e um oásis. a múmia é você, se vacilar.',
  half: [X, Z],
  ground: 'sand',
  wall: { material: 'sandstone_bricks', height: 5.5 },
  air: { ...AIR.quente, horizon: '#f6dfae', zenith: '#5f9fd2', fog: [80, 210] },
  blue: [...avenue(), ...temple(), ...dig(), ...oasis(), ...village()],
  center: [...pyramid(), ...tomb(), ...summit()],
  snacks: [{ kind: 'coco', at: [-30, 0, 18.4] }, { kind: 'pão', at: [-27, INNER, 33.6] }, { kind: 'espetinho', at: [37, INNER, 31.4] }],
  scenery: [
    ...farPyramid(-70, -96, 62), ...farPyramid(18, -118, 46), ...farPyramid(84, 92, 70), ...farPyramid(-30, 112, 40),
    ...ring(22, 88, 84, ([x, , z], i): Piece => ({ kind: 'hill', at: [x, -1.5, z], size: [40, 6 + ((i * 5) % 4) * 2, 32], layers: ['sand', 'sand', 'sand'] })),
    ...ring(16, 58, 54, ([x, , z], i): Piece => ({ kind: 'palm', at: [x, 0, z], height: 8 + (i % 3) * 1.4 }), 0.35),
  ],
});
