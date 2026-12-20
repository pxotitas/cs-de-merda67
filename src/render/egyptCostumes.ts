import { coat, pants, sleeves } from './costumes';
import { horns, kidHorns, tail, teamed } from './flock';
import { dye, flat, hide, horn, plate, ring, square, type Knot } from './furry';
import type { Color } from './palette';
import { both, loosen, type Prop, type Vec } from './prop';
import { bandana, ear, eye, limbs, skull } from './sheep';

const FRONT = { z: 0.02 };
/** Colar largo, com o meio na cor do time. */
const collar = (): Prop[] => [
  flat('torso', 'ouro', [...ring(10, 0.4, 0.315, 0, FRONT.z), ...ring(10, 0.45, 0.305, 0, FRONT.z)]),
  ...teamed([flat('torso', 'branco', [...ring(10, 0.45, 0.318, 0, FRONT.z), ...ring(10, 0.54, 0.265, 0, FRONT.z)])]),
  flat('torso', 'ouro', [...ring(10, 0.54, 0.275, 0, FRONT.z), ...ring(10, 0.62, 0.19)]),
];

/** Saiote com cinto de ouro e o pano comprido na frente. */
const kilt = (cloth: Color, apron: Color): Prop[] => [
  flat('torso', cloth, [...ring(8, 0.1, 0.285, 0, FRONT.z), ...ring(8, -0.14, 0.33, 0, FRONT.z)]),
  flat('torso', 'ouro', [...ring(8, 0.08, 0.3, 0, FRONT.z), ...ring(8, 0.15, 0.295, 0, FRONT.z)]),
  ...loosen('dangle', [0, 0.12, -0.29], [
    flat('torso', apron, plate([[-0.08, 0.1, -0.31], [0.08, 0.1, -0.31], [-0.11, -0.24, -0.35], [0.11, -0.24, -0.35]], 0.02)),
    flat('torso', 'ouro', square(0, -0.2, -0.358, 0.1, 0.022)),
    flat('torso', 'ouro', square(0, 0.11, -0.325, 0.05, 0.045)),
  ]),
];

const cuffs = (): Prop[] => [
  ...(['foreLeft', 'foreRight'] as const).map((bone) => flat(bone, 'ouro', [...ring(6, -0.1, 0.09), ...ring(6, -0.17, 0.088)])),
  ...(['shinLeft', 'shinRight'] as const).map((bone, i) => flat(bone, 'ouro', [...ring(6, -0.1, 0.104, i ? 0.03 : -0.03), ...ring(6, -0.15, 0.1, i ? 0.03 : -0.03)])),
];

/** Risco preto em volta do olho, puxado pro lado. */
const kohl = (color: Color): Prop[] => both((s) => [
  horn('head', color, [[s * 0.04, 0.225, -0.33, 0.01], [s * 0.12, 0.205, -0.33, 0.013], [s * 0.2, 0.235, -0.28, 0.01], [s * 0.235, 0.25, -0.2, 0]], 3),
]);

const STRIPES = 7;
const striped = (i: number): Color => (i % 2 ? 'azul escuro' : 'ouro');

/** Pano listrado do faraó: cobre o alto e a nuca, abre na altura da orelha e cai no peito. */
const nemes = (): Prop[] => [
  ...Array.from({ length: STRIPES }, (_, i): Prop => {
    const [low, high] = [i / STRIPES, (i + 1) / STRIPES];
    const y = (t: number) => 0.06 + t * 0.53;
    const wide = (t: number) => 0.31 - t * t * 0.2;
    const level = (t: number): Vec[] => [[-wide(t), y(t), 0.02], [wide(t), y(t), 0.02], [-wide(t) * 0.62, y(t), 0.24 - t * 0.08], [wide(t) * 0.62, y(t), 0.24 - t * 0.08], ...(t > 0.6 ? [[-0.15, y(t), -0.2 + (t - 0.6) * 0.3], [0.15, y(t), -0.2 + (t - 0.6) * 0.3]] as Vec[] : [])];
    return flat('head', striped(i), [...level(low), ...level(high)]);
  }),
  ...both((s) => Array.from({ length: 5 }, (_, i): Prop => {
    const [high, low] = [0.2 - i * 0.07, 0.2 - (i + 1) * 0.07];
    const edge = (y: number): Vec[] => [[s * 0.17, y, -0.16], [s * 0.3, y, -0.1], [s * 0.17, y, -0.06], [s * 0.3, y, 0.0]];
    return flat('head', striped(i + 1), [...edge(high), ...edge(low)]);
  })),
  flat('head', 'ouro', [[-0.19, 0.36, -0.28], [0.19, 0.36, -0.28], [-0.18, 0.43, -0.26], [0.18, 0.43, -0.26], [-0.24, 0.36, -0.02], [0.24, 0.36, -0.02], [-0.22, 0.43, -0.02], [0.22, 0.43, -0.02]]),
];

const pharaoh = (): Prop[] => dye([
  ...[hide('torso', 'pelo', [...ring(8, -0.1, 0.2, 0, 0.02), ...ring(8, 0.12, 0.27, 0, 0.02), ...ring(8, 0.42, 0.28, 0, 0.02), ...ring(8, 0.6, 0.16)])],
  tail(), ...collar(), ...kilt('tinta branca', 'azul'),
  ...skull(), ...both((s) => eye(s)), ...kohl('preto'), ...nemes(),
  // Cobra na testa.
  ...loosen('sway', [0, 0.42, -0.27], [
    horn('head', 'ouro', [[0, 0.4, -0.28, 0.024], [0, 0.48, -0.33, 0.028], [0, 0.56, -0.3, 0.022], [0, 0.6, -0.35, 0.026], [0, 0.585, -0.41, 0]], 5),
    flat('head', 'ouro', plate([[-0.055, 0.5, -0.318], [0.055, 0.5, -0.318], [0, 0.42, -0.315], [0, 0.57, -0.315]], 0.02)),
    ...both((s) => [flat('head', 'vermelho', square(s * 0.018, 0.608, -0.374, 0.008, 0.008))]),
  ]),
  // Barba postiça, presa no queixo.
  ...[0, 1, 2, 3].map((i) => flat('head', striped(i), [...ring(6, -0.03 - i * 0.05, 0.04 - i * 0.004, 0, -0.41 - i * 0.008), ...ring(6, -0.08 - i * 0.05, 0.036 - i * 0.004, 0, -0.418 - i * 0.008)])),
  // Cajado e açoite cruzados nas costas.
  horn('torso', 'ouro', [[-0.28, 0.0, 0.33, 0.022], [0.16, 0.56, 0.33, 0.022], [0.25, 0.7, 0.33, 0.022], [0.2, 0.8, 0.33, 0.022], [0.1, 0.76, 0.33, 0.018]], 5),
  horn('torso', 'azul escuro', [[0.28, 0.0, 0.36, 0.02], [-0.24, 0.68, 0.36, 0.02]], 5),
  ...loosen('wingLeft', [-0.24, 0.68, 0.36], [-0.06, 0, 0.06].map((x) => horn('torso', 'ouro', [[-0.24, 0.68, 0.36, 0.014], [-0.32 + x, 0.6, 0.4, 0.016], [-0.36 + x, 0.42, 0.4, 0.02]], 3))),
  ...sleeves(), ...pants(), ...cuffs(),
], 'caramelo');

const LINEN: readonly Color[] = ['pele', 'tinta branca', 'pele sombra'];
/** Uma volta de faixa, torta, em torno de um osso. */
const wrap = (bone: Prop['bone'] & Parameters<typeof flat>[0], i: number, y: number, height: number, radius: number, tilt: number, x = 0, z = 0, sides = 7): Prop => {
  const slant = (points: readonly Vec[]): Vec[] => points.map(([px, py, pz]) => [px, py + (px - x) * tilt, pz]);
  return flat(bone, LINEN[i % LINEN.length], slant([...ring(sides, y, radius, x, z), ...ring(sides, y + height, radius, x, z)]));
};
/** Ponta de faixa solta. */
const strip = (bone: 'torso' | 'head', path: readonly Vec[], color: Color = 'pele'): Prop =>
  flat(bone, color, path.flatMap(([x, y, z]): Vec[] => [[x - 0.03, y, z], [x + 0.03, y, z], [x, y, z + 0.015]]));

const mummy = (): Prop[] => dye([
  coat('pele sombra'),
  ...[0, 1, 2, 3, 4, 5].map((i) => wrap('torso', i, -0.12 + i * 0.1, 0.085, [0.235, 0.27, 0.292, 0.298, 0.292, 0.27][i], i % 2 ? 0.16 : -0.13, 0, 0.02, 8)),
  ...bandana(),
  ...skull(), ...ear(-1), ...both((s) => eye(s, 'nenhuma')),
  // Só os olhos, o focinho e uma orelha ficaram de fora.
  ...both((s) => [flat('head', 'verde claro', square(s * 0.1, 0.262, -0.326, 0.02, 0.026))]),
  ...[0, 1].map((i) => wrap('head', i, 0.02 + i * 0.07, 0.085, 0.205, i ? 0.12 : -0.1, 0, 0.0)),
  ...[0, 1, 2].map((i) => wrap('head', i + 1, 0.34 + i * 0.085, 0.1, [0.235, 0.215, 0.16][i], i % 2 ? 0.14 : -0.12, 0, -0.08 + i * 0.02, 8)),
  flat('head', 'pele', [[-0.2, 0.1, 0.1], [0.2, 0.1, 0.1], [-0.2, 0.36, 0.1], [0.2, 0.36, 0.1], [-0.17, 0.1, -0.1], [0.17, 0.1, -0.1], [-0.19, 0.36, -0.12], [0.19, 0.36, -0.12], [0, 0.22, 0.2]]),
  // Faixa atravessada no focinho.
  flat('head', 'tinta branca', [[-0.1, 0.17, -0.36], [0.1, 0.12, -0.36], [-0.1, 0.12, -0.4], [0.1, 0.07, -0.4], [-0.11, 0.1, -0.26], [0.11, 0.06, -0.26]]),
  ...loosen('sway', [0.1, 0.5, -0.02], [strip('head', [[0.1, 0.5, -0.02], [0.2, 0.62, 0.04], [0.3, 0.56, 0.1]]), strip('head', [[0.08, 0.5, 0.05], [0.12, 0.6, 0.14]], 'tinta branca')]),
  ...loosen('tail', [0, 0.1, 0.28], [strip('torso', [[0, 0.12, 0.3], [0.04, -0.06, 0.4], [-0.02, -0.26, 0.42]]), strip('torso', [[0.1, 0.1, 0.28], [0.16, -0.14, 0.36]], 'tinta branca')]),
  ...loosen('dangle', [-0.2, 0.2, -0.22], [strip('torso', [[-0.2, 0.2, -0.24], [-0.24, 0.02, -0.32], [-0.2, -0.16, -0.31]], 'tinta branca')]),
  ...horns(kidHorns),
  ...limbs('pele sombra'),
  ...(['foreLeft', 'foreRight'] as const).flatMap((bone, b) => [0, 1].map((i) => wrap(bone, i + b, -0.06 - i * 0.09, 0.06, 0.093, i ? 0.3 : -0.3, 0, 0, 5))),
  ...(['legLeft', 'legRight'] as const).flatMap((bone, b) => [0, 1].map((i) => wrap(bone, i + b, -0.12 - i * 0.12, 0.07, 0.122, i ? 0.25 : -0.25, b ? 0.03 : -0.03, 0, 5))),
  ...(['shinLeft', 'shinRight'] as const).map((bone, b) => wrap(bone, b + 1, -0.1, 0.07, 0.104, 0.25, b ? 0.03 : -0.03, 0, 5)),
], 'escura');

/** Orelha de chacal: alta, pontuda, dourada por dentro. */
const jackalEar = (s: number): Prop[] => loosen(s < 0 ? 'earLeft' : 'earRight', [s * 0.1, 0.4, -0.04], [
  hide('head', 'pelo', [[s * 0.03, 0.39, -0.1], [s * 0.18, 0.36, -0.08], [s * 0.04, 0.39, 0.04], [s * 0.18, 0.36, 0.04], [s * 0.2, 0.6, -0.04], [s * 0.1, 0.62, -0.04], [s * 0.17, 0.9, -0.03]]),
  flat('head', 'ouro', plate([[s * 0.06, 0.43, -0.108], [s * 0.16, 0.41, -0.1], [s * 0.18, 0.6, -0.07], [s * 0.12, 0.61, -0.07], [s * 0.168, 0.8, -0.05]], 0.02)),
]);
const ankh: readonly Knot[] = [[0, 0.3, -0.35, 0.014], [0.045, 0.35, -0.35, 0.014], [0.03, 0.41, -0.345, 0.014], [-0.03, 0.41, -0.345, 0.014], [-0.045, 0.35, -0.35, 0.014], [0, 0.3, -0.35, 0.014], [0, 0.18, -0.35, 0.014]];

const anubis = (): Prop[] => dye([
  coat('breu'), tail(), ...collar(), ...kilt('vinho', 'ouro'),
  ...loosen('sway', [0, 0.42, -0.33], [horn('torso', 'ouro', ankh, 4), flat('torso', 'ouro', square(0, 0.275, -0.362, 0.055, 0.016))]),
  ...skull(), ...both((s) => eye(s, 'bravo')), ...both(jackalEar),
  hide('head', 'pelo', [...ring(6, 0.1, 0.15, 0, 0.03), ...ring(6, 0.42, 0.15), ...ring(6, 0.5, 0.09)]), ...kohl('ouro'),
  // Focinho comprido de chacal, por cima do de cabrito.
  hide('head', 'pelo', [[-0.08, 0.2, -0.3], [0.08, 0.2, -0.3], [-0.09, 0.04, -0.28], [0.09, 0.04, -0.28], [-0.045, 0.14, -0.6], [0.045, 0.14, -0.6], [-0.05, 0.05, -0.6], [0.05, 0.05, -0.6]]),
  flat('head', 'ouro', [[-0.035, 0.145, -0.6], [0.035, 0.145, -0.6], [-0.03, 0.1, -0.625], [0.03, 0.1, -0.625], [-0.03, 0.15, -0.56], [0.03, 0.15, -0.56]]),
  // Pano listrado descendo pela nuca e pelos ombros.
  ...[0, 1, 2, 3, 4].map((i) => flat('head', striped(i), [...plate([[-0.19 - i * 0.012, 0.4 - i * 0.09, 0.1], [0.19 + i * 0.012, 0.4 - i * 0.09, 0.1], [-0.2 - i * 0.012, 0.31 - i * 0.09, 0.12], [0.2 + i * 0.012, 0.31 - i * 0.09, 0.12]], 0.07)])),
  ...both((s) => [0, 1, 2, 3].map((i) => flat('head', striped(i), [[s * 0.15, 0.22 - i * 0.08, -0.12], [s * 0.26, 0.22 - i * 0.08, -0.1], [s * 0.15, 0.22 - i * 0.08, 0.1], [s * 0.26, 0.22 - i * 0.08, 0.12], [s * 0.15, 0.14 - i * 0.08, -0.12], [s * 0.27, 0.14 - i * 0.08, -0.1], [s * 0.15, 0.14 - i * 0.08, 0.1], [s * 0.27, 0.14 - i * 0.08, 0.12]]))),
  // Cajado nas costas.
  horn('torso', 'ouro', [[-0.3, -0.16, 0.34, 0.02], [0.28, 0.74, 0.34, 0.02], [0.37, 0.8, 0.34, 0.03], [0.44, 0.72, 0.34, 0]], 5),
  ...sleeves('breu'), ...pants('breu'), ...cuffs(),
], 'preta');

/** Quarta leva, junto com o mapa do egito. */
export const EGYPT = {
  'bode faraó': pharaoh,
  'ovelha múmia': mummy,
  'cabrito anúbis': anubis,
} satisfies Record<string, () => Prop[]>;
