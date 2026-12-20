import { coat, fluffyHead, pants, sheepBody, sleeves, turned, underHat } from './costumes';
import { bareHead, beard, curl, forelock, goatHorns, horns, kidHorns, sides, tail, teamed } from './flock';
import { dye, flat, hide, horn, plate, ring, square, type Knot } from './furry';
import { both, loosen, type Prop, type Vec } from './prop';
import { bandana, ear, eye, face, limbs, skull } from './sheep';

/** Aro fino de arame: o contorno do capacete de vidro. */
const hoop = (points: readonly Vec[], radius = 0.012): Prop => horn('head', 'branco', [...points, points[0]].map(([x, y, z]): Knot => [x, y, z, radius]), 3);
const circle = (count: number, at: (cos: number, sin: number) => Vec): Vec[] => Array.from({ length: count }, (_, i) => at(Math.cos((i / count) * Math.PI * 2), Math.sin((i / count) * Math.PI * 2)));
/** Costura clara atravessando o traje escuro. */
const seam = (bone: 'torso' | 'legLeft' | 'legRight', points: readonly Vec[]): Prop => horn(bone, 'branco', points.map(([x, y, z]): Knot => [x, y, z, 0.007]), 3);

/** Saem por fora do capacete, abrem pros lados e voltam na ponta. */
const leopoldoHorns = (s: number): Knot[] => [[s * 0.17, 0.5, -0.02, 0.066], [s * 0.26, 0.58, -0.01, 0.058], [s * 0.34, 0.7, 0.01, 0.046], [s * 0.355, 0.84, 0.02, 0.03], [s * 0.31, 0.97, 0.02, 0]];
const GLASS = { y: 0.24, z: -0.1, wide: 0.33, tall: 0.345, deep: 0.43 };

/** Personagem de um amigo da dona: cabrito astronauta de traje preto, olho aceso e chifre pra fora do vidro. */
const leopoldo = (): Prop[] => dye([
  flat('torso', 'breu', [...ring(8, -0.1, 0.235, 0, 0.02), ...ring(8, 0.14, 0.29, 0, 0.02), ...ring(8, 0.46, 0.295, 0, 0.02), ...ring(8, 0.6, 0.2)]),
  // Mochila de ar, com a luz acesa atrás.
  flat('torso', 'grafite', sides((s): Vec[] => [[s * 0.17, 0.04, 0.27], [s * 0.17, 0.5, 0.27], [s * 0.15, 0.06, 0.42], [s * 0.15, 0.47, 0.42]])),
  ...both((s) => [seam('torso', [[s * 0.12, 0.56, -0.2], [s * 0.2, 0.4, -0.25], [s * 0.2, 0.06, -0.24]])]),
  // Caixa do peito, válvulas e as mangueiras que dão a volta na cintura.
  flat('torso', 'branco', square(0, 0.36, -0.305, 0.105, 0.085)),
  flat('torso', 'breu', square(0, 0.36, -0.318, 0.092, 0.072)),
  flat('torso', 'branco', square(-0.045, 0.36, -0.328, 0.014, 0.036)),
  ...loosen('blinker', [0.045, 0.39, -0.33], [flat('torso', 'violeta', square(0.045, 0.39, -0.332, 0.018, 0.018))]),
  ...both((s) => [
    flat('torso', 'cinza', [...circle(6, (c, n): Vec => [s * 0.08 + c * 0.034, 0.215 + n * 0.034, -0.32]), ...circle(6, (c, n): Vec => [s * 0.08 + c * 0.028, 0.215 + n * 0.028, -0.35])]),
    horn('torso', 'grafite', [[s * 0.08, 0.2, -0.345, 0.024], [s * 0.1, 0.11, -0.36, 0.024], [s * 0.21, 0.08, -0.29, 0.024], [s * 0.29, 0.14, -0.1, 0.024]], 5),
  ]),
  flat('torso', 'grafite', [...ring(8, -0.02, 0.272, 0, 0.02), ...ring(8, 0.05, 0.28, 0, 0.02)]),
  flat('torso', 'branco', square(0, 0.015, -0.268, 0.05, 0.034)),
  flat('torso', 'breu', square(0, 0.015, -0.28, 0.036, 0.022)),
  ...both((s) => [flat('torso', 'breu', [...plate([[s * 0.1, 0.05, -0.27], [s * 0.2, 0.05, -0.235], [s * 0.1, -0.08, -0.27], [s * 0.2, -0.08, -0.235]], 0.05)])]),
  ...teamed([flat('torso', 'branco', [...ring(8, 0.5, 0.272, 0, 0.02), ...ring(8, 0.57, 0.235, 0, 0.01)])]),
  // Gola de metal onde o vidro encaixa.
  flat('head', 'cinza', [...ring(10, -0.1, 0.23, 0, -0.04), ...ring(10, -0.05, 0.245, 0, -0.04)]),
  ...skull(),
  // Orelha curta, dobrada pra caber no vidro.
  ...both((s) => loosen(s < 0 ? 'earLeft' : 'earRight', [s * 0.15, 0.29, -0.03], [
    hide('head', 'pelo', [[s * 0.13, 0.33, -0.05], [s * 0.13, 0.25, -0.05], [s * 0.15, 0.29, 0.01], [s * 0.24, 0.27, -0.08], [s * 0.3, 0.17, -0.09], [s * 0.21, 0.2, -0.04]]),
    flat('head', 'branco', plate([[s * 0.18, 0.265, -0.082], [s * 0.24, 0.25, -0.1], [s * 0.28, 0.185, -0.1], [s * 0.21, 0.215, -0.08]], 0.015)),
  ])),
  ...both((s) => [flat('head', 'branco', [...plate([[s * 0.05, 0.235, -0.315], [s * 0.165, 0.3, -0.3], [s * 0.15, 0.245, -0.31], [s * 0.07, 0.29, -0.31]], 0.02)])]),
  ...loosen('lids', [0, 0.31, 0], both((s) => [hide('head', 'pelo', plate([[s * 0.04, 0.31, -0.33], [s * 0.18, 0.31, -0.32], [s * 0.04, 0.22, -0.335], [s * 0.18, 0.22, -0.325]], 0.02))])),
  forelock(), flat('head', 'cinza', plate([[-0.045, 0.1, -0.478], [0.045, 0.1, -0.478], [-0.03, 0.06, -0.484], [0.03, 0.06, -0.484]], 0.02)),
  // O vidro é só o contorno: um aro de frente, um arco por trás, a testeira e o brilho.
  hoop(circle(14, (c, n) => [c * GLASS.wide, GLASS.y + n * GLASS.tall, GLASS.z])),
  ...[GLASS.deep * 0.8, -GLASS.deep * 0.9].map((deep) => horn('head', 'branco', Array.from({ length: 7 }, (_, i): Knot => {
    const angle = ((i + 0.5) / 7) * Math.PI;
    return [Math.cos(angle) * GLASS.wide * 0.86, GLASS.y + GLASS.tall * 0.66, GLASS.z + Math.sin(angle) * deep, 0.007];
  }), 3)),
  horn('head', 'branco', Array.from({ length: 6 }, (_, i): Knot => {
    const angle = Math.PI / 2 - (i / 5) * Math.PI;
    return [0, GLASS.y + Math.sin(angle) * GLASS.tall, GLASS.z + Math.cos(angle) * GLASS.deep * 0.8, 0.007];
  }), 3),
  horn('head', 'branco', [[-0.2, 0.42, -0.36, 0.005], [-0.25, 0.32, -0.36, 0.013], [-0.26, 0.2, -0.36, 0.004]], 3),
  ...both((s) => [
    horn('head', 'grafite', leopoldoHorns(s), 6),
    ...[0, 1, 2].map((i) => {
      const [x, y, z, r] = leopoldoHorns(s)[0];
      return horn('head', 'cinza', [[x + s * i * 0.032, y + i * 0.03 - 0.012, z, r + 0.008 - i * 0.002], [x + s * (i * 0.032 + 0.012), y + i * 0.03, z, r + 0.008 - i * 0.002]], 6);
    }),
  ]),
  // Emblema no braço.
  flat('armLeft', 'branco', circle(8, (c, n): Vec => [-0.205, -0.05 + n * 0.045, c * 0.045]).flatMap(([x, y, z]): Vec[] => [[x, y, z], [x + 0.06, y, z]])),
  flat('armLeft', 'breu', circle(3, (c, n): Vec => [-0.213, -0.05 + c * 0.034, n * 0.034]).flatMap(([x, y, z]): Vec[] => [[x, y, z], [x + 0.05, y, z]])),
  ...limbs('breu'),
  ...(['foreLeft', 'foreRight'] as const).map((bone) => flat(bone, 'branco', [...ring(6, -0.185, 0.084), ...ring(6, -0.2, 0.084)])),
  ...(['shinLeft', 'shinRight'] as const).map((bone, i) => flat(bone, 'branco', [...ring(6, -0.17, 0.092, i ? 0.03 : -0.03), ...ring(6, -0.185, 0.092, i ? 0.03 : -0.03)])),
], 'preta');

const bee = (): Prop[] => dye([
  coat('amarelo'),
  ...[-0.02, 0.18, 0.38].map((y) => flat('torso', 'preto', [...ring(8, y, 0.276 + (y < 0 ? -0.02 : 0.008), 0, 0.02), ...ring(8, y + 0.09, 0.284, 0, 0.02)])),
  flat('torso', 'preto', [...ring(5, 0.06, 0.06, 0, 0.28), [0, 0.02, 0.46]]),
  ...both((s) => loosen(s < 0 ? 'wingLeft' : 'wingRight', [s * 0.06, 0.4, 0.27], [
    flat('torso', 'tela', plate([[s * 0.06, 0.44, 0.28], [s * 0.3, 0.68, 0.36], [s * 0.46, 0.6, 0.38], [s * 0.42, 0.42, 0.36], [s * 0.08, 0.34, 0.28]], 0.015)),
    flat('torso', 'branco', plate([[s * 0.07, 0.34, 0.28], [s * 0.32, 0.36, 0.34], [s * 0.36, 0.22, 0.34], [s * 0.2, 0.16, 0.32], [s * 0.08, 0.26, 0.28]], 0.015)),
  ])),
  ...bandana(), ...face('nenhuma'), ...fluffyHead(),
  ...loosen('sway', [0, 0.52, -0.06], both((s) => [
    horn('head', 'preto', [[s * 0.06, 0.5, -0.08, 0.014], [s * 0.09, 0.68, -0.12, 0.011], [s * 0.15, 0.78, -0.18, 0.01]], 4),
    flat('head', 'amarelo', [...ring(5, 0.75, 0.034, s * 0.155, -0.185), ...ring(5, 0.82, 0.034, s * 0.155, -0.185)]),
  ])),
  ...limbs(),
], 'escura');

const vampire = (): Prop[] => dye([
  coat('breu'),
  flat('torso', 'branco', plate([[-0.1, 0.52, -0.25], [0.1, 0.52, -0.25], [-0.09, 0.08, -0.28], [0.09, 0.08, -0.28]], 0.05)),
  flat('torso', 'vinho', plate([[-0.12, 0.24, -0.3], [0.12, 0.24, -0.3], [-0.13, 0.02, -0.285], [0.13, 0.02, -0.285], [0, -0.03, -0.285]], 0.03)),
  ...teamed([flat('torso', 'branco', [...sides((s): Vec[] => [[s * 0.075, 0.42, -0.31], [s * 0.075, 0.34, -0.31], [s * 0.02, 0.38, -0.325]]), [0, 0.38, -0.28]])]),
  // Capa em dois panos, que abrem no pulo.
  ...both((s) => loosen(s < 0 ? 'wingLeft' : 'wingRight', [s * 0.04, 0.5, 0.24], [
    flat('torso', 'breu', [[s * 0.0, 0.58, 0.22], [s * 0.28, 0.56, 0.1], [s * 0.36, -0.42, 0.3], [s * 0.0, -0.46, 0.38], [s * 0.18, 0.1, 0.36], [s * 0.3, 0.2, 0.2]]),
    flat('torso', 'vermelho', plate([[s * 0.29, 0.54, 0.09], [s * 0.31, 0.2, 0.17], [s * 0.36, -0.4, 0.28], [s * 0.3, -0.38, 0.29], [s * 0.24, 0.5, 0.14]], 0.015)),
  ])),
  ...both((s) => [flat('torso', 'vermelho', plate([[s * 0.1, 0.52, 0.06], [s * 0.3, 0.5, 0.0], [s * 0.32, 0.8, 0.14], [s * 0.1, 0.72, 0.2]], 0.02))]),
  ...bareHead('bravo'), forelock(), ...horns(goatHorns),
  ...both((s) => [flat('head', 'branco', [...plate([[s * 0.03, 0.0, -0.475], [s * 0.065, 0.0, -0.47], [s * 0.048, -0.075, -0.47]], 0.015)])]),
  ...sleeves('breu'), ...pants('breu'),
], 'grisalha');

/** Macacão de dinossauro com espinho nas costas e o capuz de dentinho. */
const dino = (): Prop[] => dye([
  coat('verde'),
  flat('torso', 'verde claro', plate([[-0.13, 0.5, -0.25], [0.13, 0.5, -0.25], [-0.17, 0.1, -0.285], [0.17, 0.1, -0.285], [-0.1, -0.08, -0.22], [0.1, -0.08, -0.22]], 0.05)),
  ...loosen('tail', [0, 0.04, 0.22], [
    horn('torso', 'verde', [[0, 0.06, 0.2, 0.15], [0, -0.04, 0.38, 0.11], [0, -0.1, 0.56, 0.065], [0, -0.06, 0.74, 0]], 6),
    ...[[0.06, 0.34], [-0.0, 0.5], [-0.02, 0.62]].map(([y, z]) => flat('torso', 'amarelo', [[-0.02, y, z - 0.05], [0.02, y, z - 0.05], [-0.02, y - 0.02, z + 0.05], [0.02, y - 0.02, z + 0.05], [0, y + 0.11, z + 0.02]])),
  ]),
  ...[0.16, 0.32, 0.48].map((y) => flat('torso', 'amarelo', [[-0.025, y - 0.06, 0.27], [0.025, y - 0.06, 0.27], [-0.025, y + 0.06, 0.27], [0.025, y + 0.06, 0.27], [0, y + 0.02, 0.39]])),
  ...bandana(), ...face('nenhuma'),
  flat('head', 'verde', [...ring(9, -0.02, 0.2, 0, 0.06), ...ring(9, 0.2, 0.235, 0, 0.06), ...ring(9, 0.42, 0.225, 0, 0.03), ...ring(8, 0.56, 0.14, 0, 0.0)]),
  flat('head', 'verde', [...sides((s): Vec[] => [[s * 0.18, 0.4, -0.05], [s * 0.15, 0.39, -0.36], [s * 0.15, 0.49, -0.3], [s * 0.17, 0.54, -0.06]]), [0, 0.52, -0.34]]),
  ...[-0.12, -0.06, 0, 0.06, 0.12].map((x) => flat('head', 'branco', plate([[x - 0.022, 0.4, -0.362], [x + 0.022, 0.4, -0.362], [x, 0.345, -0.366]], 0.02))),
  ...both((s) => [flat('head', 'branco', square(s * 0.12, 0.555, -0.24, 0.036, 0.036)), flat('head', 'preto', square(s * 0.12, 0.555, -0.252, 0.015, 0.024))]),
  ...[0.2, 0.36, 0.52].map((y, i) => flat('head', 'amarelo', [[-0.025, y - 0.05, 0.22 - i * 0.04], [0.025, y - 0.05, 0.22 - i * 0.04], [-0.025, y + 0.07, 0.2 - i * 0.06], [0.025, y + 0.07, 0.2 - i * 0.06], [0, y + 0.05, 0.38 - i * 0.06]])),
  ...sleeves('verde'), ...pants('verde'),
], 'clara');

const MANE = ['vermelho', 'laranja', 'amarelo', 'verde', 'azul', 'violeta'] as const;
const unicorn = (): Prop[] => dye([
  ...sheepBody(), ...face('nenhuma'), ...underHat(),
  horn('head', 'ouro', [[0, 0.4, -0.2, 0.05], [0, 0.56, -0.28, 0.034], [0, 0.78, -0.38, 0]], 6),
  ...[0.46, 0.55, 0.64].map((y, i) => horn('head', 'branco', [[0, y, -0.23 - i * 0.042, 0.05 - i * 0.011], [0, y + 0.018, -0.238 - i * 0.042, 0.046 - i * 0.011]], 6)),
  // Crina arco-íris caindo pra um lado.
  ...loosen('sway', [0, 0.46, 0.04], MANE.map((color, i) => {
    const z = -0.16 + i * 0.07;
    return horn('head', color, [[0, 0.43, z, 0.05], [0.08, 0.55 - Math.abs(i - 2) * 0.02, z + 0.02, 0.055], [0.22, 0.42, z + 0.06, 0.045], [0.27, 0.22 - i * 0.02, z + 0.1, 0.0]], 5);
  })),
  ...loosen('tail', [0, 0.12, 0.28], MANE.slice(0, 5).map((color, i) => horn('torso', color, [[0, 0.14, 0.26, 0.03], [(i - 2) * 0.04, 0.16, 0.42, 0.04], [(i - 2) * 0.07, -0.02, 0.52, 0.034], [(i - 2) * 0.08, -0.2, 0.5, 0]], 4))),
  ...limbs(),
], 'branca');

/** Pijama preto com os ossos pintados. */
const skeleton = (): Prop[] => dye([
  coat('breu'), tail(),
  flat('torso', 'branco', plate([[-0.02, 0.5, -0.275], [0.02, 0.5, -0.275], [-0.02, 0.02, -0.285], [0.02, 0.02, -0.285]], 0.03)),
  ...[0.42, 0.33, 0.24].flatMap((y, i) => both((s) => [horn('torso', 'branco', [[s * 0.02, y, -0.28, 0.016], [s * (0.14 - i * 0.015), y + 0.015, -0.285, 0.016], [s * (0.23 - i * 0.02), y - 0.03, -0.2, 0.013], [s * (0.25 - i * 0.02), y - 0.06, -0.12, 0]], 4)])),
  ...both((s) => [flat('torso', 'branco', plate([[s * 0.02, 0.05, -0.28], [s * 0.15, 0.09, -0.27], [s * 0.13, 0.0, -0.27], [s * 0.05, -0.04, -0.25]], 0.03))]),
  ...bandana(), ...skull(), ...both(ear),
  // Caveira por cima da cara.
  flat('head', 'branco', [...sides((s): Vec[] => [[s * 0.16, 0.4, -0.2], [s * 0.185, 0.28, -0.2], [s * 0.15, 0.2, -0.31], [s * 0.14, 0.38, -0.29], [s * 0.07, 0.16, -0.36]])]),
  flat('head', 'branco', [...sides((s): Vec[] => [[s * 0.08, 0.2, -0.36], [s * 0.088, 0.06, -0.49], [s * 0.066, 0.16, -0.48], [s * 0.07, 0.03, -0.3]])]),
  ...both((s) => [
    flat('head', 'breu', [...circle(6, (c, n): Vec => [s * 0.095 + c * 0.05, 0.285 + n * 0.054, -0.335]), ...circle(6, (c, n): Vec => [s * 0.095 + c * 0.05, 0.285 + n * 0.054, -0.3])]),
    flat('head', 'breu', plate([[s * 0.012, 0.075, -0.5], [s * 0.045, 0.09, -0.496], [s * 0.03, 0.13, -0.492]], 0.02)),
  ]),
  ...loosen('blinker', [0, 0.285, -0.34], both((s) => [flat('head', 'vermelho', square(s * 0.095, 0.285, -0.35, 0.016, 0.016))])),
  ...horns(goatHorns), hide('head', 'pelo', [...ring(6, 0.2, 0.16, 0, 0.04), ...ring(6, 0.41, 0.15, 0, 0)]),
  ...limbs('breu'),
  ...(['legLeft', 'legRight'] as const).map((bone, i) => flat(bone, 'branco', plate([[-0.025, 0, -0.12], [0.025, 0, -0.12], [-0.02, -0.27, -0.106], [0.02, -0.27, -0.106]].map(([x, y, z]): Vec => [x + (i ? 0.03 : -0.03), y, z]), 0.02))),
  ...(['shinLeft', 'shinRight'] as const).map((bone, i) => flat(bone, 'branco', plate([[-0.022, -0.03, -0.105], [0.022, -0.03, -0.105], [-0.018, -0.17, -0.092], [0.018, -0.17, -0.092]].map(([x, y, z]): Vec => [x + (i ? 0.03 : -0.03), y, z]), 0.02))),
], 'preta');

const clown = (): Prop[] => dye([
  coat('amarelo'),
  ...[[-0.13, 0.4, 'azul'], [0.12, 0.3, 'vermelho'], [-0.1, 0.14, 'verde'], [0.14, 0.08, 'azul']].map(([x, y, color]) => flat('torso', color as 'azul', circle(6, (c, n): Vec => [(x as number) + c * 0.045, (y as number) + n * 0.045, -0.29]).flatMap(([a, b, z]): Vec[] => [[a, b, z], [a, b, z + 0.06]]))),
  // Gola de babado.
  ...teamed([flat('torso', 'branco', [...ring(10, 0.49, 0.33, 0, 0), ...ring(10, 0.53, 0.35, 0, 0), ...ring(8, 0.58, 0.2)])]),
  ...face('nenhuma'),
  ...loosen('blinker', [0, 0.1, -0.5], [flat('head', 'vermelho', [...ring(7, 0.055, 0.045, 0, -0.5), ...ring(7, 0.1, 0.062, 0, -0.5), ...ring(7, 0.15, 0.045, 0, -0.5)])]),
  ...both((s) => [
    flat('head', 'azul', plate([[s * 0.09, 0.35, -0.325], [s * 0.13, 0.35, -0.322], [s * 0.11, 0.42, -0.3]], 0.02)),
    ...([[0.21, 0.4, 0.02, 0.13], [0.25, 0.26, 0.04, 0.12], [0.17, 0.5, 0.06, 0.1]] as const).map(([x, y, z, r], i) => flat('head', i === 1 ? 'laranja' : 'vermelho', [...ring(6, y - r * 0.6, r * 0.75, s * x, z), ...ring(6, y, r, s * x, z), ...ring(6, y + r * 0.6, r * 0.7, s * x, z)])),
  ]),
  hide('head', 'lã', [...ring(6, 0.3, 0.18, 0, 0.04), ...ring(6, 0.44, 0.15, 0, 0)]),
  // Chapeuzinho torto com a flor que balança.
  ...loosen('sway', [0.04, 0.44, -0.06], [
    turned('head', 'azul', [[0.43, 0.11], [0.45, 0.11]], 0.04, -0.06), turned('head', 'azul', [[0.44, 0.07], [0.56, 0.075]], 0.04, -0.06),
    horn('head', 'verde', [[0.07, 0.55, -0.06, 0.008], [0.12, 0.7, -0.06, 0.008], [0.12, 0.71, -0.06, 0]], 3),
    flat('head', 'rosa', circle(7, (c, n): Vec => [0.12 + c * 0.05, 0.73 + n * 0.05, -0.08]).flatMap(([x, y, z]): Vec[] => [[x, y, z], [x, y, z + 0.03]])),
  ]),
  ...sleeves('vermelho'), ...pants('azul'),
], 'branca');

/** Armadura de placas, elmo com a lua e a espada embainhada nas costas. */
const samurai = (): Prop[] => dye([
  coat('breu'),
  ...[0.4, 0.28, 0.16].map((y) => flat('torso', 'tinta vermelha', [...ring(8, y - 0.06, 0.3, 0, 0.02), ...ring(8, y + 0.04, 0.286, 0, 0.02)])),
  flat('torso', 'ouro', [...ring(8, 0.04, 0.292, 0, 0.02), ...ring(8, 0.09, 0.292, 0, 0.02)]),
  ...[-0.18, 0, 0.18].map((x) => flat('torso', 'tinta vermelha', plate([[x - 0.08, 0.04, -0.27 + Math.abs(x) * 0.2], [x + 0.08, 0.04, -0.27 + Math.abs(x) * 0.2], [x - 0.09, -0.16, -0.3 + Math.abs(x) * 0.2], [x + 0.09, -0.16, -0.3 + Math.abs(x) * 0.2]], 0.03))),
  ...both((s) => [flat('torso', 'tinta vermelha', [[s * 0.24, 0.6, -0.12], [s * 0.24, 0.6, 0.14], [s * 0.42, 0.5, -0.13], [s * 0.42, 0.5, 0.15], [s * 0.43, 0.36, -0.12], [s * 0.43, 0.36, 0.14], [s * 0.3, 0.5, 0]])]),
  horn('torso', 'breu', [[-0.3, -0.02, 0.32, 0.022], [0, 0.3, 0.33, 0.024], [0.26, 0.6, 0.3, 0.022]], 4),
  horn('torso', 'ouro', [[0.26, 0.6, 0.3, 0.05], [0.28, 0.62, 0.3, 0.05], [0.38, 0.75, 0.28, 0.018]], 5),
  tail(), ...bandana(), ...bareHead('bravo'), beard(0.2),
  turned('head', 'breu', [[0.36, 0.23], [0.47, 0.2], [0.56, 0.1]]),
  flat('head', 'tinta vermelha', [...ring(9, 0.3, 0.33, 0, 0.04), ...ring(9, 0.38, 0.23, 0, 0)]),
  // Meia-lua dourada na testa.
  ...both((s) => [horn('head', 'ouro', [[s * 0.0, 0.42, -0.26, 0.03], [s * 0.12, 0.48, -0.27, 0.026], [s * 0.2, 0.6, -0.26, 0.018], [s * 0.21, 0.74, -0.24, 0]], 4)]),
  ...sleeves('breu'), ...pants('breu'),
], 'grisalha');

const sunflower = (): Prop[] => dye([
  ...sheepBody(), ...skull(), ...both((s) => eye(s, 'nenhuma')),
  hide('head', 'lã', [...ring(7, 0.12, 0.19, 0, 0.06), ...ring(7, 0.42, 0.17, 0, 0.02)]),
  // Pétalas em volta da cara: a flor acompanha o balanço.
  ...loosen('sway', [0, 0.24, -0.06], Array.from({ length: 11 }, (_, i): Prop => {
    const angle = (i / 11) * Math.PI * 2 + 0.28;
    const [c, n] = [Math.cos(angle), Math.sin(angle)];
    const at = (reach: number, aside: number, z: number): Vec => [c * reach - n * aside, 0.24 + n * reach + c * aside, z];
    return flat('head', i % 2 ? 'amarelo' : 'ouro', [at(0.18, 0.06, -0.08), at(0.18, -0.06, -0.08), at(0.34, 0.075, -0.12), at(0.34, -0.075, -0.12), at(0.46, 0, -0.09), at(0.3, 0, -0.05), at(0.18, 0, -0.04)]);
  })),
  flat('head', 'madeira', circle(10, (c, n): Vec => [c * 0.215, 0.25 + n * 0.215, -0.1]).flatMap(([x, y, z]): Vec[] => [[x, y, z], [x, y, z + 0.06]])),
  ...both((s) => [flat('torso', 'verde', [[s * 0.12, 0.5, -0.2], [s * 0.38, 0.62, -0.16], [s * 0.5, 0.5, -0.1], [s * 0.34, 0.44, -0.14], [s * 0.3, 0.54, -0.22]])]),
  ...limbs(),
], 'caramelo');

const diver = (): Prop[] => dye([
  coat('azul escuro'),
  ...both((s) => [seam('torso', [[s * 0.14, 0.54, -0.21], [s * 0.2, 0.3, -0.255], [s * 0.16, -0.06, -0.2]])]),
  // Cilindro amarelo nas costas e a mangueira até a boca.
  turned('torso', 'amarelo', [[-0.02, 0.07], [0.04, 0.105], [0.42, 0.105], [0.5, 0.05]], 0, 0.36), turned('torso', 'ferro', [[0.49, 0.035], [0.57, 0.035]], 0, 0.36, 6),
  flat('torso', 'preto', [...ring(8, 0.06, 0.285, 0, 0.02), ...ring(8, 0.12, 0.288, 0, 0.02)]), flat('torso', 'cinza', square(0, 0.09, -0.285, 0.045, 0.035)),
  tail(), ...bandana(), ...bareHead('nenhuma'), ...horns(kidHorns),
  flat('head', 'laranja', plate([[-0.2, 0.36, -0.325], [0.2, 0.36, -0.325], [-0.2, 0.2, -0.34], [0.2, 0.2, -0.34]], 0.02)),
  ...both((s) => [flat('head', 'tela', square(s * 0.1, 0.28, -0.345, 0.078, 0.06)), flat('head', 'branco', square(s * 0.1, 0.275, -0.356, 0.036, 0.042)), flat('head', 'preto', square(s * 0.096, 0.27, -0.366, 0.02, 0.03))]),
  ...loosen('sway', [0.2, 0.2, -0.2], [
    horn('head', 'laranja', [[0.06, 0.04, -0.49, 0.025], [0.2, 0.06, -0.4, 0.025], [0.25, 0.24, -0.2, 0.025], [0.25, 0.62, -0.12, 0.025]], 5),
    flat('head', 'vermelho', [...ring(5, 0.6, 0.034, 0.25, -0.12), ...ring(5, 0.68, 0.034, 0.25, -0.12)]),
  ]),
  ...limbs('azul escuro'),
  ...(['shinLeft', 'shinRight'] as const).map((bone, i) => flat(bone, 'amarelo', [[-0.1, -0.345, -0.02], [0.1, -0.345, -0.02], [-0.15, -0.345, -0.36], [0.15, -0.345, -0.36], [-0.08, -0.27, -0.04], [0.08, -0.27, -0.04], [0, -0.33, -0.38]].map(([x, y, z]): Vec => [x + (i ? 0.04 : -0.04), y, z]))),
], 'caramelo');

/** Pedra preta rachada, com a cratera acesa no lugar do topete. */
const volcano = (): Prop[] => dye([
  coat('grafite'),
  ...([[[-0.2, 0.5], [-0.1, 0.36], [-0.15, 0.22], [-0.04, 0.08]], [[0.18, 0.44], [0.08, 0.3], [0.16, 0.16], [0.1, -0.02]], [[-0.1, 0.36], [0.08, 0.3], [0.08, 0.3]]] as const).map((path) => horn('torso', 'lava', path.map(([x, y]): Knot => [x, y, -0.285 + Math.abs(x) * 0.12, 0.014]), 4)),
  ...bandana(), ...skull(), ...both((s) => eye(s, 'bravo')), ...horns(curl),
  turned('head', 'grafite', [[0.3, 0.235], [0.42, 0.21], [0.56, 0.12], [0.58, 0.13]]), turned('head', 'lava', [[0.57, 0.1], [0.595, 0.1]]),
  ...both((s) => [horn('head', 'lava', [[s * 0.09, 0.57, -0.13, 0.02], [s * 0.15, 0.46, -0.21, 0.022], [s * 0.13, 0.38, -0.25, 0.012]], 4)]),
  ...loosen('flame', [0, 0.58, -0.03], [turned('head', 'laranja', [[0.58, 0.075], [0.66, 0.095], [0.8, 0.045], [0.92, 0.004]], 0, -0.03, 6)]),
  ...loosen('ember', [0, 0.58, -0.05], [turned('head', 'amarelo', [[0.585, 0.06], [0.66, 0.075], [0.8, 0.004]], 0, -0.07, 5)]),
  ...limbs('grafite'),
], 'preta');

/** Lençol com dois furos, que não engana ninguém. */
const ghost = (): Prop[] => dye([
  flat('torso', 'branco', [...ring(10, -0.16, 0.34, 0, 0.02), ...ring(10, 0.2, 0.315, 0, 0.02), ...ring(10, 0.5, 0.26, 0, 0.01), ...ring(8, 0.62, 0.17)]),
  ...Array.from({ length: 8 }, (_, i): Prop => {
    const angle = (i / 8) * Math.PI * 2;
    const [x, z] = [Math.cos(angle) * 0.3, Math.sin(angle) * 0.3 + 0.02];
    return flat('torso', i % 2 ? 'tinta branca' : 'branco', [...ring(4, -0.12, 0.1, x, z), [x * 1.12, -0.32 - (i % 3) * 0.04, z * 1.12]]);
  }),
  ...bandana(), ...skull(), ...both(ear), ...both((s) => eye(s, 'nenhuma')),
  flat('head', 'branco', [...ring(10, 0.37, 0.235, 0, -0.04), ...ring(10, 0.48, 0.23, 0, -0.04), ...ring(8, 0.6, 0.13, 0, -0.02)]),
  flat('head', 'branco', [...ring(8, -0.06, 0.22, 0, 0.13), ...ring(8, 0.2, 0.23, 0, 0.11), ...ring(8, 0.42, 0.22, 0, 0.04)]),
  // Corrente de plástico.
  ...loosen('dangle', [0, 0.46, -0.28], [horn('torso', 'ferro', [[-0.22, 0.46, -0.22, 0.02], [-0.12, 0.24, -0.35, 0.02], [0, 0.18, -0.37, 0.02], [0.12, 0.24, -0.35, 0.02], [0.22, 0.46, -0.22, 0.02]], 4), flat('torso', 'ferro', square(0, 0.12, -0.39, 0.045, 0.05))]),
  ...sleeves('branco'), ...pants(),
], 'branca');

/** Terceira leva. */
export const PARTY = {
  leopoldo,
  'ovelha abelha': bee,
  'bode vampiro': vampire,
  'cabrito dinossauro': dino,
  'ovelha unicórnio': unicorn,
  'bode esqueleto': skeleton,
  'ovelha palhaça': clown,
  'bode samurai': samurai,
  'ovelha girassol': sunflower,
  'cabrito mergulhador': diver,
  'carneiro vulcão': volcano,
  'ovelha fantasma': ghost,
} satisfies Record<string, () => Prop[]>;
