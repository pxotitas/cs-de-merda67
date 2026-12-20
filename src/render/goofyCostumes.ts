import { coat, fluffyHead, pants, sheepBody, sleeves, turned, underHat } from './costumes';
import { bareHead, curl, forelock, horns, kidHorns, tail, teamed, TRUNK } from './flock';
import { dye, flat, hide, horn, plate, ring, square, tuft, type Knot } from './furry';
import type { Color } from './palette';
import { both, loosen, type Prop, type Vec } from './prop';
import { bandana, ear, eye, face, fleece, limbs, skull } from './sheep';

const circle = (count: number, at: (cos: number, sin: number) => Vec): Vec[] => Array.from({ length: count }, (_, i) => at(Math.cos((i / count) * Math.PI * 2), Math.sin((i / count) * Math.PI * 2)));
const belt = (color: Color, y: number, tall: number, radius: number, x = 0): Prop => flat('torso', color, [...ring(8, y, radius, x, 0.02), ...ring(8, y + tall, radius, x, 0.02)]);

/** Sem camisa, bermuda florida, parafina no nariz e a prancha nas costas. */
const surfer = (): Prop[] => dye([
  hide('torso', 'pelo', TRUNK), tail(), ...bandana(),
  flat('torso', 'tela', [...ring(8, -0.16, 0.27, 0, 0.02), ...ring(8, 0.1, 0.285, 0, 0.02)]),
  ...[[-0.14, -0.05, 'rosa'], [0.05, 0.03, 'amarelo'], [0.17, -0.08, 'rosa']].map(([x, y, color]) => flat('torso', color as Color, circle(5, (c, n): Vec => [(x as number) + c * 0.04, (y as number) + n * 0.04, -0.272 + Math.abs(x as number) * 0.25]).flatMap(([a, b, z]): Vec[] => [[a, b, z], [a, b, z + 0.05]]))),
  belt('branco', 0.08, 0.04, 0.29),
  // Colar de dente.
  ...loosen('dangle', [0, 0.46, -0.27], [flat('torso', 'branco', plate([[-0.03, 0.41, -0.315], [0.03, 0.41, -0.315], [0, 0.31, -0.32]], 0.02))]),
  // Prancha com a faixa no meio e a quilha.
  flat('torso', 'amarelo', [[0.12, -0.42, 0], [-0.12, -0.42, 0], [0.2, 0.1, 0], [-0.2, 0.1, 0], [0.18, 0.65, 0], [-0.18, 0.65, 0], [0, 1.08, 0]].flatMap(([x, y]): Vec[] => [[x + (y - 0.3) * 0.3, y, 0.36], [x + (y - 0.3) * 0.3, y, 0.41]])),
  flat('torso', 'laranja', [[0.035, -0.4], [-0.035, -0.4], [0.035, 0.9], [-0.035, 0.9]].flatMap(([x, y]): Vec[] => [[x + (y - 0.3) * 0.3, y, 0.35], [x + (y - 0.3) * 0.3, y, 0.42]])),
  flat('torso', 'vermelho', [[-0.2, -0.36, 0.41], [-0.16, -0.16, 0.41], [-0.21, -0.36, 0.43], [-0.17, -0.16, 0.43], [-0.23, -0.38, 0.54]]),
  ...skull(), ...both((s) => [...ear(s), ...eye(s, 'tédio')]), ...horns(kidHorns),
  hide('head', 'pelo', [...ring(6, 0.1, 0.15, 0, 0.03), ...ring(6, 0.42, 0.15, 0, 0)]),
  flat('head', 'branco', plate([[-0.06, 0.16, -0.478], [0.06, 0.16, -0.478], [-0.07, 0.11, -0.49], [0.07, 0.11, -0.49]], 0.03)),
  // Cabelo queimado de sol, jogado pro lado.
  ...loosen('sway', [0, 0.42, -0.08], [[-0.16, 0.36], [-0.06, 0.44], [0.06, 0.46], [0.15, 0.4]].map(([x, y], i) => horn('head', i % 2 ? 'amarelo' : 'ouro', [[x, y, 0.02, 0.07], [x + 0.06, y + 0.12, -0.12, 0.07], [x + 0.16, y + 0.06, -0.25, 0.045], [x + 0.2, y - 0.06, -0.3, 0]], 5))),
  ...sleeves(), ...pants(),
], 'caramelo');

/** A regata não dá conta, e a barriga chega antes dele. */
const chubby = (): Prop[] => dye([
  hide('torso', 'pelo', [...ring(9, -0.2, 0.26, 0, 0), ...ring(9, -0.04, 0.37, 0, -0.02), ...ring(9, 0.18, 0.4, 0, -0.02), ...ring(9, 0.4, 0.34, 0, 0), ...ring(8, 0.6, 0.2)]),
  // Barriga solta, que balança quando ele corre.
  ...loosen('dangle', [0, 0.36, -0.2], [
    hide('torso', 'focinho', [...circle(9, (c, n): Vec => [c * 0.3, 0.1 + n * 0.22, -0.32]), ...circle(8, (c, n): Vec => [c * 0.19, 0.07 + n * 0.14, -0.49])]),
    flat('torso', 'pele sombra', square(0, 0.06, -0.5, 0.018, 0.022)),
  ]),
  flat('torso', 'branco', [...ring(9, 0.26, 0.405, 0, -0.02), ...ring(9, 0.42, 0.35, 0, 0), ...ring(8, 0.56, 0.24)]),
  flat('torso', 'fritura', circle(6, (c, n): Vec => [0.12 + c * 0.045, 0.34 + n * 0.035, -0.4]).flatMap(([x, y, z]): Vec[] => [[x, y, z], [x, y, z + 0.08]])),
  flat('torso', 'jeans', [...ring(9, -0.24, 0.29, 0, 0), ...ring(9, -0.08, 0.37, 0, 0)]),
  tail(), ...teamed([flat('torso', 'branco', [...ring(9, 0.5, 0.32, 0, 0.01), ...ring(9, 0.62, 0.21, 0, -0.01)])]),
  ...face('nenhuma'), ...horns(kidHorns), forelock(),
  hide('head', 'pelo', [...ring(7, -0.06, 0.22, 0, -0.04), ...ring(7, 0.1, 0.245, 0, -0.06), ...ring(7, 0.3, 0.19, 0, -0.02), ...ring(6, 0.42, 0.14)]),
  // Bochecha e papada.
  ...both((s) => [tuft('head', 'focinho', [s * 0.15, 0.1, -0.28], [0.1, 0.085, 0.1], 6)]),
  hide('head', 'focinho', [...ring(7, -0.1, 0.15, 0, -0.16), ...ring(7, -0.02, 0.19, 0, -0.18)]),
  // Coxinha guardada na orelha, pra mais tarde.
  ...loosen('sway', [0.24, 0.34, -0.06], [turned('head', 'fritura', [[0.3, 0.06], [0.36, 0.075], [0.46, 0.012]], 0.24, -0.08, 7)]),
  ...limbs(),
], 'clara');

const shiny = (props: readonly Prop[]): Prop[] => props.map((prop) => ({ ...prop, rainbow: true }));
/** Ovelha comum, de lã que não se decide. Homenagem a um nome de etiqueta famoso. */
const sheep = (): Prop[] => dye([...shiny(fleece()), ...bandana(), ...face('tédio'), ...shiny(fluffyHead()), ...limbs()], 'comum');

/** Mochila de entrega, capacete aberto e pressa. */
const courier = (): Prop[] => dye([
  coat('breu'),
  flat('torso', 'cinza', [...ring(8, 0.26, 0.288, 0, 0.02), ...ring(8, 0.31, 0.29, 0, 0.02)]),
  ...both((s) => [flat('torso', 'vermelho', plate([[s * 0.12, 0.56, -0.2], [s * 0.18, 0.56, -0.18], [s * 0.16, 0.12, -0.265], [s * 0.22, 0.12, -0.24]], 0.04))]),
  flat('torso', 'vermelho', [[-0.3, -0.06], [0.3, -0.06], [-0.3, 0.56], [0.3, 0.56]].flatMap(([x, y]): Vec[] => [[x, y, 0.27], [x, y, 0.68]])),
  flat('torso', 'branco', [[-0.16, 0.16], [0.16, 0.16], [-0.16, 0.38], [0.16, 0.38]].flatMap(([x, y]): Vec[] => [[x, y, 0.6], [x, y, 0.69]])),
  // Pastel desenhado na mochila.
  flat('torso', 'fritura', [[-0.1, 0.22], [0.1, 0.22], [0.08, 0.31], [0, 0.35], [-0.08, 0.31]].flatMap(([x, y]): Vec[] => [[x, y, 0.65], [x, y, 0.7]])),
  ...loosen('sway', [0, 0.56, 0.48], [flat('torso', 'tinta vermelha', [[-0.31, 0.56, 0.26], [0.31, 0.56, 0.26], [-0.31, 0.56, 0.69], [0.31, 0.56, 0.69], [-0.29, 0.62, 0.3], [0.29, 0.62, 0.3], [-0.29, 0.62, 0.66], [0.29, 0.62, 0.66]])]),
  ...bandana(), ...face('tédio'), ...underHat(),
  flat('head', 'amarelo', [...ring(9, 0.3, 0.25, 0, 0.05), ...ring(9, 0.46, 0.245, 0, 0.0), ...ring(9, 0.6, 0.17, 0, 0.0), ...ring(6, 0.66, 0.07)]),
  flat('head', 'preto', [...ring(9, 0.4, 0.253, 0, 0.0), ...ring(9, 0.44, 0.253, 0, 0.0)]),
  flat('head', 'tela', plate([[-0.2, 0.42, -0.27], [0.2, 0.42, -0.27], [-0.22, 0.56, -0.33], [0.22, 0.56, -0.33]], 0.02)),
  ...sleeves('breu'), ...pants('jeans'),
], 'grisalha');

/** Nuvem carregada: chove na barra e o raio pisca. */
const cloud = (): Prop[] => dye([
  ...fleece(), ...bandana(),
  ...[[-0.24, 0.02, 0.0], [0.24, 0.04, 0.02], [0, 0.0, 0.26]].map(([x, y, z]) => tuft('torso', 'lã', [x, y, z], [0.18, 0.13, 0.17], 5)),
  ...loosen('blinker', [0.02, 0.2, -0.36], [flat('torso', 'amarelo', plate([[0.05, 0.36, -0.37], [-0.06, 0.19, -0.37], [0.02, 0.2, -0.37]], 0.03)), flat('torso', 'amarelo', plate([[0.0, 0.22, -0.37], [0.08, 0.22, -0.37], [-0.04, 0.02, -0.37]], 0.03))]),
  ...loosen('dangle', [0, -0.06, 0], [[-0.22, -0.05], [0.0, -0.22], [0.22, -0.02], [0.0, 0.2]].map(([x, z], i) => horn('torso', 'tela', [[x, -0.1 - (i % 2) * 0.06, z, 0], [x, -0.18 - (i % 2) * 0.06, z, 0.02], [x, -0.21 - (i % 2) * 0.06, z, 0]], 4))),
  ...face('tédio'), ...fluffyHead(),
  // Arco-íris de orelha a orelha.
  ...(['vermelho', 'amarelo', 'verde', 'azul'] as const).map((color, i) => horn('head', color, Array.from({ length: 6 }, (_, k): Knot => {
    const angle = (k / 5) * Math.PI;
    const reach = 0.42 - i * 0.04;
    return [Math.cos(angle) * reach, 0.4 + Math.sin(angle) * reach, 0.04, 0.024];
  }), 3)),
  ...limbs(),
], 'branca');

/** Camisa xadrez de festa junina, chapéu de palha e o matinho na boca. */
const hayseed = (): Prop[] => dye([
  coat('tinta vermelha'),
  ...[0.02, 0.2, 0.38].map((y) => belt('branco', y, 0.035, y === 0.02 ? 0.262 : 0.284)),
  ...[-0.16, 0, 0.16].map((x) => flat('torso', 'azul escuro', plate([[x - 0.018, 0.5, -0.27 + Math.abs(x) * 0.25], [x + 0.018, 0.5, -0.27 + Math.abs(x) * 0.25], [x - 0.018, 0.1, -0.272 + Math.abs(x) * 0.25], [x + 0.018, 0.1, -0.272 + Math.abs(x) * 0.25]], 0.03))),
  flat('torso', 'amarelo', plate([[0.1, 0.12, -0.285], [0.2, 0.14, -0.26], [0.1, 0.02, -0.285], [0.2, 0.04, -0.25]], 0.04)),
  tail(), ...bandana(), ...bareHead('tédio'), ...horns(kidHorns),
  turned('head', 'chifre', [[0.4, 0.22], [0.6, 0.16]]), turned('head', 'vermelho', [[0.42, 0.228], [0.47, 0.215]]),
  flat('head', 'chifre', [...ring(10, 0.38, 0.4, 0, -0.04), ...ring(10, 0.41, 0.38, 0, -0.04)]),
  // Palha escapando da aba.
  ...loosen('sway', [0.3, 0.4, -0.1], [[0.36, -0.14], [0.4, 0.04], [-0.38, 0.1]].map(([x, z]) => horn('head', 'fritura clara', [[x, 0.4, z, 0.014], [x * 1.18, 0.46, z * 1.2, 0]], 3))),
  // Bigode pintado de carvão e o dente que falta.
  ...both((s) => [flat('head', 'preto', plate([[s * 0.01, 0.055, -0.488], [s * 0.085, 0.07, -0.475], [s * 0.07, 0.04, -0.482]], 0.02))]),
  ...loosen('dangle', [0.05, 0.0, -0.47], [horn('head', 'verde claro', [[0.05, 0.0, -0.47, 0.01], [0.12, 0.01, -0.6, 0.009], [0.16, -0.04, -0.7, 0.008]], 3), flat('head', 'ouro', [...ring(4, -0.07, 0.022, 0.165, -0.71), ...ring(4, -0.01, 0.012, 0.16, -0.7)])]),
  ...sleeves('tinta vermelha'), ...pants('jeans'),
], 'caramelo');

/** Saiu do banho pra jogar: touca, toalha, espuma e o patinho. */
const bather = (): Prop[] => dye([
  ...sheepBody(),
  flat('torso', 'rosa', [...ring(9, -0.26, 0.35, 0, 0.02), ...ring(9, 0.14, 0.375, 0, 0.02), ...ring(9, 0.2, 0.35, 0, 0.02)]),
  belt('branco', -0.2, 0.04, 0.372), belt('branco', 0.08, 0.03, 0.39),
  ...loosen('dangle', [0.2, 0.16, -0.28], [flat('torso', 'rosa', plate([[0.14, 0.2, -0.34], [0.26, 0.18, -0.3], [0.16, -0.06, -0.37], [0.26, -0.04, -0.34]], 0.03))]),
  ...face('nenhuma'),
  turned('head', 'tela', [[0.36, 0.23], [0.46, 0.26], [0.58, 0.21], [0.65, 0.09]], 0, 0.0, 9),
  flat('head', 'branco', [...ring(10, 0.345, 0.25, 0, 0.0), ...ring(10, 0.385, 0.25, 0, 0.0)]),
  hide('head', 'lã', [...ring(6, 0.12, 0.18, 0, 0.06), ...ring(6, 0.36, 0.17, 0, 0.04)]),
  // Espuma no ombro e na cabeça.
  ...[[-0.26, 0.5, -0.04, 0.08], [-0.2, 0.6, 0.04, 0.06], [0.2, 0.16, 0.36, 0.08]].map(([x, y, z, r]) => flat('torso', 'branco', [...ring(6, y - r * 0.6, r * 0.7, x, z), ...ring(6, y, r, x, z), ...ring(6, y + r * 0.7, r * 0.6, x, z)])),
  // Patinho de borracha em cima da touca.
  ...loosen('sway', [0, 0.64, -0.02], [
    flat('head', 'amarelo', [...ring(7, 0.64, 0.07, 0, 0), ...ring(7, 0.7, 0.1, 0, 0), ...ring(7, 0.75, 0.07, 0, 0.0), [0, 0.79, 0.13]]),
    flat('head', 'amarelo', [...ring(6, 0.75, 0.045, 0, -0.05), ...ring(6, 0.81, 0.058, 0, -0.05), ...ring(6, 0.86, 0.035, 0, -0.05)]),
    flat('head', 'laranja', [[-0.03, 0.8, -0.1], [0.03, 0.8, -0.1], [-0.025, 0.81, -0.15], [0.025, 0.81, -0.15], [0, 0.825, -0.1]]),
    ...both((s) => [flat('head', 'preto', square(s * 0.032, 0.83, -0.106, 0.008, 0.01))]),
  ]),
  ...limbs(),
], 'clara');

/** Peitoral de bronze, saia de tiras e a crista vermelha no elmo. */
const gladiator = (): Prop[] => dye([
  hide('torso', 'lã', TRUNK),
  flat('torso', 'bronze', [...ring(8, 0.12, 0.285, 0, 0.02), ...ring(8, 0.42, 0.295, 0, 0.02), ...ring(8, 0.54, 0.24, 0, 0.01)]),
  ...both((s) => [flat('torso', 'bronze escuro', circle(6, (c, n): Vec => [s * 0.1 + c * 0.07, 0.36 + n * 0.055, -0.3]).flatMap(([x, y, z]): Vec[] => [[x, y, z], [x, y, z + 0.08]]))]),
  belt('couro', 0.06, 0.08, 0.292), flat('torso', 'ouro', square(0, 0.1, -0.29, 0.05, 0.045)),
  ...loosen('dangle', [0, 0.08, 0], Array.from({ length: 9 }, (_, i): Prop => {
    const angle = (i / 9) * Math.PI * 2 + 0.17;
    const [x, z] = [Math.cos(angle), Math.sin(angle)];
    const at = (aside: number, reach: number, y: number): Vec => [x * reach - z * aside, y, z * reach + x * aside + 0.02];
    return flat('torso', i % 2 ? 'couro' : 'tinta vermelha', [at(-0.085, 0.27, 0.08), at(0.085, 0.27, 0.08), at(-0.085, 0.34, -0.2), at(0.085, 0.34, -0.2), at(-0.08, 0.31, -0.2), at(0.08, 0.31, -0.2)]);
  })),
  tail(), ...bandana(), ...skull(), ...both((s) => eye(s, 'bravo')), ...horns(curl),
  hide('head', 'pelo', [...ring(6, 0.1, 0.15, 0, 0.03), ...ring(6, 0.42, 0.15, 0, 0)]),
  turned('head', 'bronze', [[0.35, 0.235], [0.48, 0.22], [0.6, 0.11]]),
  flat('head', 'bronze escuro', [...ring(9, 0.35, 0.265, 0, -0.04), ...ring(9, 0.385, 0.25, 0, -0.04)]),
  ...loosen('sway', [0, 0.56, 0], [flat('head', 'vermelho', [[-0.28, 0.5], [-0.22, 0.72], [-0.04, 0.84], [0.16, 0.78], [0.28, 0.56], [0.24, 0.36]].flatMap(([z, y]): Vec[] => [[-0.03, y, z], [0.03, y, z]]))]),
  ...sleeves(), ...pants(),
  ...(['foreLeft', 'foreRight'] as const).map((bone) => flat(bone, 'bronze', [...ring(6, -0.04, 0.1), ...ring(6, -0.18, 0.088)])),
], 'grisalha');

/** Cabeleira de metaleiro, óculos de estrela, jaqueta de couro com tacha e a guitarra em V nas costas. */
const rockstar = (): Prop[] => dye([
  coat('breu'),
  flat('torso', 'tinta branca', plate([[-0.07, 0.5, -0.255], [0.07, 0.5, -0.255], [-0.1, 0.0, -0.275], [0.1, 0.0, -0.275]], 0.04)),
  // Lapela aberta e as tachas.
  ...both((s) => [
    flat('torso', 'grafite', plate([[s * 0.08, 0.54, -0.25], [s * 0.2, 0.46, -0.25], [s * 0.1, 0.26, -0.3], [s * 0.17, 0.5, -0.24]], 0.03)),
    ...[0.14, 0.02].map((y) => flat('torso', 'cinza', square(s * 0.15, y, -0.275, 0.014, 0.014))),
    flat('torso', 'grafite', [[s * 0.22, 0.6, -0.1], [s * 0.22, 0.6, 0.12], [s * 0.37, 0.52, -0.1], [s * 0.37, 0.52, 0.12], [s * 0.25, 0.48, 0]]),
    horn('torso', 'cinza', [[s * 0.3, 0.55, 0.0, 0.035], [s * 0.35, 0.68, 0.0, 0]], 5),
  ]),
  belt('couro', -0.02, 0.06, 0.262), flat('torso', 'ouro', square(0, 0.01, -0.262, 0.045, 0.035)),
  ...loosen('tail', [0.2, 0, -0.16], [horn('torso', 'cinza', [[0.2, -0.0, -0.18, 0.012], [0.27, -0.14, -0.14, 0.012], [0.27, -0.04, 0.06, 0.012]], 4)]),
  // Guitarra: duas pontas pra baixo, braço comprido e a mão em cima.
  flat('torso', 'vermelho', [[-0.02, 0.2], [0.1, 0.26], [-0.34, -0.14], [-0.22, -0.24], [0.0, 0.06]].flatMap(([x, y]): Vec[] => [[x, y, 0.34], [x, y, 0.4]])),
  flat('torso', 'vermelho', [[-0.02, 0.2], [0.1, 0.26], [0.0, -0.36], [0.14, -0.34], [0.12, 0.08]].flatMap(([x, y]): Vec[] => [[x, y, 0.34], [x, y, 0.4]])),
  flat('torso', 'madeira', [[0.0, 0.16], [0.06, 0.12], [0.3, 0.8], [0.35, 0.78]].flatMap(([x, y]): Vec[] => [[x, y, 0.37], [x, y, 0.42]])),
  flat('torso', 'vermelho', [[0.28, 0.78], [0.38, 0.75], [0.3, 0.96], [0.46, 0.88]].flatMap(([x, y]): Vec[] => [[x, y, 0.35], [x, y, 0.41]])),
  flat('torso', 'branco', [[-0.03, 0.06], [0.05, 0.04], [0.0, 0.14], [0.08, 0.12]].flatMap(([x, y]): Vec[] => [[x, y, 0.38], [x, y, 0.425]])),
  ...bandana(), ...skull(), ...both(ear), ...horns((s) => [[s * 0.1, 0.4, -0.1, 0.055], [s * 0.2, 0.52, -0.06, 0.046], [s * 0.26, 0.68, -0.08, 0.03], [s * 0.22, 0.82, -0.14, 0]]),
  // Óculos de estrela.
  ...both((s) => [
    ...circle(5, (c, n) => [n, c, 0]).map(([dx, dy]): Prop => flat('head', 'laranja', plate([[s * 0.105 + dx * 0.11, 0.275 + dy * 0.11, -0.34], [s * 0.105 + dy * 0.05 - dx * 0.02, 0.275 - dx * 0.05 - dy * 0.02, -0.34], [s * 0.105 - dy * 0.05 - dx * 0.02, 0.275 + dx * 0.05 - dy * 0.02, -0.34]], 0.02))),
    flat('head', 'preto', circle(6, (c, n): Vec => [s * 0.105 + c * 0.044, 0.275 + n * 0.044, -0.35]).flatMap(([x, y, z]): Vec[] => [[x, y, z], [x, y, z + 0.02]])),
  ]),
  flat('head', 'laranja', square(0, 0.285, -0.335, 0.03, 0.01)),
  // Cabelo até o ombro, que voa quando ele corre, e a faixa na testa.
  hide('head', 'lã', [...ring(8, 0.3, 0.2, 0, 0.03), ...ring(8, 0.44, 0.215, 0, -0.01), ...ring(7, 0.57, 0.12, 0, -0.01)]),
  flat('head', 'vermelho', [...ring(9, 0.375, 0.235, 0, -0.04), ...ring(9, 0.425, 0.235, 0, -0.04)]),
  ...loosen('sway', [0, 0.36, 0.08], [[-0.2, 0.02], [-0.12, 0.14], [0, 0.18], [0.12, 0.14], [0.2, 0.02]].map(([x, z], i) => hide('head', 'lã', [[x - 0.07, 0.4, z], [x + 0.07, 0.4, z], [x, 0.4, z + 0.07], [x * 1.25 - 0.06, 0.05, z + 0.05], [x * 1.25 + 0.06, 0.05, z + 0.05], [x * 1.25, 0.06, z + 0.13], [x * 1.4, -0.16 - (i % 2) * 0.07, z + 0.1]]))),
  // Cavanhaque.
  hide('head', 'lã', [[-0.04, -0.02, -0.42], [0.04, -0.02, -0.42], [0, -0.02, -0.34], [0, -0.16, -0.41]]),
  ...sleeves('breu'), ...pants('jeans'),
  ...(['foreLeft', 'foreRight'] as const).map((bone) => flat(bone, 'cinza', [...ring(6, -0.12, 0.09), ...ring(6, -0.16, 0.09)])),
], 'ruiva');

/** Quinta leva. */
export const GOOFY = {
  'cabrito surfista': surfer,
  'cabrito gordo': chubby,
  _sheep: sheep,
  'bode motoboy': courier,
  'ovelha nuvem': cloud,
  'cabrito caipira': hayseed,
  'ovelha de banho': bather,
  'carneiro gladiador': gladiator,
  'bode rockstar': rockstar,
} satisfies Record<string, () => Prop[]>;
