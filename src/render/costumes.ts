import type { Bone } from './bones';
import { bareHead, beard, curl, forelock, goatHorns, horns, kidHorns, sides, tail, teamed, TRUNK } from './flock';
import { dye, flat, hide, horn, plate, ring, square, type Knot } from './furry';
import type { Color } from './palette';
import { both, loosen, type Prop, type Vec } from './prop';
import { bandana, ear, eye, face, fleece, HEAD_SIDE_WOOL, HEAD_WOOL, limbs, skull, skullCap, wool } from './sheep';

/** Sólido de revolução em pé na cabeça: pares de altura e raio. */
export const turned = (bone: Bone, color: Color, levels: readonly (readonly [y: number, radius: number])[], x = 0, z = -0.03, count = 8): Prop =>
  flat(bone, color, levels.flatMap(([y, radius]) => ring(count, y, radius, x, z)));
/** Lã da cabeça sem o topete, pra caber chapéu. */
export const underHat = (): Prop[] => [skullCap(), ...wool('head', [HEAD_WOOL[2]], [])];
export const fluffyHead = (): Prop[] => wool('head', HEAD_WOOL, HEAD_SIDE_WOOL);
export const sheepBody = (): Prop[] => [...fleece(), ...bandana()];
/** Casaco justo por cima do tronco. */
export const coat = (color: Color): Prop => flat('torso', color, TRUNK);
/** Óculos: duas lentes e a ponte. */
const shades = (color: Color, half = 0.066): Prop[] => [
  ...both((s) => [flat('head', color, square(s * 0.105, 0.275, -0.345, half, 0.046)), flat('head', color, plate([[s * 0.17, 0.29, -0.33], [s * 0.19, 0.29, -0.06], [s * 0.17, 0.27, -0.33], [s * 0.19, 0.27, -0.06]], 0.01))]),
  flat('head', color, square(0, 0.295, -0.345, 0.05, 0.01)),
];
export const pants = (color?: Color): Prop[] => limbs(color).filter(({ bone }) => /^(leg|shin)/.test(bone));
export const sleeves = (color?: Color): Prop[] => limbs(color).filter(({ bone }) => /^(arm|fore)/.test(bone));

/** Chifre em lira, com a tocha acesa no meio. */
const lyre = (s: number): Knot[] => [[s * 0.08, 0.38, -0.1, 0.062], [s * 0.2, 0.5, -0.06, 0.056], [s * 0.29, 0.64, -0.01, 0.046], [s * 0.28, 0.8, 0.02, 0.034], [s * 0.2, 0.93, 0.02, 0.018], [s * 0.17, 1.0, 0.0, 0]];
const wing = (s: number): Prop[] => loosen(s < 0 ? 'wingLeft' : 'wingRight', [s * 0.08, 0.38, 0.26], [
  flat('torso', 'preto', plate([[s * 0.08, 0.5, 0.25], [s * 0.42, 0.78, 0.36], [s * 0.36, 0.42, 0.34], [s * 0.1, 0.25, 0.26]], 0.02)),
  flat('torso', 'vinho', plate([[s * 0.36, 0.7, 0.35], [s * 0.62, 0.62, 0.4], [s * 0.5, 0.3, 0.37], [s * 0.3, 0.36, 0.33]], 0.02)),
]);
const beephomet = (): Prop[] => dye([
  coat('vinho'),
  flat('torso', 'preto', [...ring(8, -0.1, 0.23, 0, 0.02), ...ring(8, 0.2, 0.285, 0, 0.02)]),
  tail(), ...bandana(), ...both(wing),
  flat('torso', 'ouro', plate([[0, 0.34, -0.31], [0.06, 0.25, -0.31], [-0.06, 0.25, -0.31], [0, 0.16, -0.31]], 0.04)),
  ...skull(), ...both(ear),
  ...both((s) => [flat('head', 'amarelo', square(s * 0.11, 0.272, -0.302, 0.058, 0.05)), flat('head', 'vermelho', square(s * 0.105, 0.265, -0.314, 0.045, 0.014))]),
  forelock(), beard(0.26), ...horns(lyre),
  turned('head', 'ouro', [[0.42, 0.04], [0.6, 0.05], [0.63, 0.06]], 0, -0.05, 6),
  ...loosen('flame', [0, 0.62, -0.05], [turned('head', 'laranja', [[0.62, 0.045], [0.7, 0.066], [0.8, 0.034], [0.9, 0.004]], 0, -0.05, 6)]),
  ...loosen('ember', [0, 0.62, -0.07], [turned('head', 'amarelo', [[0.625, 0.045], [0.68, 0.06], [0.77, 0.004]], 0, -0.08, 5)]),
  ...limbs(),
], 'preta');

const player = (): Prop[] => dye([
  ...teamed([coat('branco')]),
  flat('torso', 'branco', [...ring(8, 0.5, 0.262, 0, 0.02), ...ring(8, 0.62, 0.16)]),
  // Camisa dez, atrás.
  flat('torso', 'branco', plate([[-0.1, 0.42, 0.275], [-0.06, 0.42, 0.275], [-0.1, 0.16, 0.285], [-0.06, 0.16, 0.285]])),
  flat('torso', 'branco', plate([[0, 0.42, 0.275], [0.12, 0.42, 0.275], [0, 0.16, 0.285], [0.12, 0.16, 0.285]])),
  ...teamed([flat('torso', 'branco', plate([[0.04, 0.36, 0.285], [0.08, 0.36, 0.285], [0.04, 0.22, 0.295], [0.08, 0.22, 0.295]]))]),
  flat('torso', 'branco', [...ring(8, -0.12, 0.2, 0, 0.02), ...ring(8, 0.02, 0.245, 0, 0.02)]),
  tail(), ...bareHead('nenhuma'), ...horns(kidHorns),
  // Moicano descolorido.
  ...loosen('sway', [0, 0.4, 0], [flat('head', 'amarelo', [[-0.05, 0.36, -0.2], [0.05, 0.36, -0.2], [-0.045, 0.38, 0.18], [0.045, 0.38, 0.18], [0, 0.56, -0.22], [0, 0.62, -0.02], [0, 0.54, 0.2], [-0.03, 0.18, 0.2], [0.03, 0.18, 0.2]])]),
  flat('head', 'branco', [...ring(8, 0.34, 0.185, 0, -0.05), ...ring(8, 0.385, 0.178, 0, -0.04)]),
  ...sleeves(), ...pants(),
], 'caramelo');

/** Gorro que cai pro lado, com pompom. */
const nightcap = (color: Color, trim: Color): Prop[] => [
  turned('head', trim, [[0.36, 0.25], [0.44, 0.25]]),
  turned('head', color, [[0.42, 0.235], [0.56, 0.17]]),
  ...loosen('sway', [0, 0.52, -0.03], [
    horn('head', color, [[0, 0.5, -0.03, 0.17], [0.08, 0.68, 0, 0.11], [0.22, 0.7, 0.03, 0.06], [0.32, 0.58, 0.05, 0.035]], 6),
    turned('head', trim, [[0.48, 0.03], [0.53, 0.065], [0.58, 0.03]], 0.33, 0.05, 6),
  ]),
];
const christmas = (): Prop[] => dye([
  coat('vermelho'),
  flat('torso', 'branco', [...ring(8, -0.1, 0.225, 0, 0.02), ...ring(8, 0.0, 0.265, 0, 0.02)]),
  flat('torso', 'preto', [...ring(8, 0.14, 0.283, 0, 0.02), ...ring(8, 0.22, 0.29, 0, 0.02)]),
  flat('torso', 'ouro', square(0, 0.18, -0.285, 0.05, 0.045)),
  ...bandana(), ...face('nenhuma'), ...underHat(), ...nightcap('vermelho', 'branco'),
  ...loosen('blinker', [0, 0.135, -0.48], [flat('head', 'vermelho', [...ring(6, 0.09, 0.05, 0, -0.49), ...ring(6, 0.18, 0.045, 0, -0.475)])]),
  ...limbs('vermelho'),
], 'branca');

const believer = (): Prop[] => dye([
  coat('tinta branca'),
  flat('torso', 'azul escuro', [...ring(8, -0.1, 0.215, 0, 0.02), ...ring(8, 0.06, 0.27, 0, 0.02)]),
  flat('torso', 'ouro', square(0, 0.04, -0.262, 0.03, 0.025)),
  ...teamed([
    flat('torso', 'branco', [[-0.035, 0.52, -0.25], [0.035, 0.52, -0.25], [-0.05, 0.2, -0.295], [0.05, 0.2, -0.295], [0, 0.12, -0.29], [0, 0.3, -0.305]]),
    flat('torso', 'branco', [...ring(8, 0.5, 0.275, 0, 0.02), ...ring(8, 0.6, 0.19)]),
  ]),
  // O livro debaixo do braço.
  flat('torso', 'preto', [[-0.34, 0.06, -0.12], [-0.34, 0.06, 0.1], [-0.34, 0.34, -0.12], [-0.34, 0.34, 0.1], [-0.27, 0.06, -0.12], [-0.27, 0.06, 0.1], [-0.27, 0.34, -0.12], [-0.27, 0.34, 0.1]]),
  flat('torso', 'ouro', [[-0.348, 0.17, -0.03], [-0.348, 0.17, 0.01], [-0.348, 0.29, -0.03], [-0.348, 0.29, 0.01], [-0.33, 0.17, -0.03], [-0.33, 0.29, 0.01]]),
  ...face('nenhuma'),
  // Cabelo lambido pro lado.
  hide('head', 'lã', [[-0.19, 0.36, -0.2], [0.17, 0.42, -0.24], [0.19, 0.34, -0.06], [-0.19, 0.3, 0.02], [0.1, 0.52, -0.12], [-0.1, 0.5, -0.1], [0.14, 0.46, 0.14], [-0.14, 0.44, 0.14], [0, 0.22, 0.2], [0, 0.5, 0.1]]),
  ...sleeves('tinta branca'), ...pants('azul escuro'),
], 'branca');

/** Boné de gomos coloridos com a hélice em cima. */
const propellerCap = (): Prop[] => {
  const colors: Color[] = ['vermelho', 'amarelo', 'azul', 'verde', 'vermelho', 'amarelo', 'azul', 'verde'];
  const gores = colors.map((color, i): Prop => {
    const at = (turn: number, y: number, radius: number): Vec => [Math.cos(turn) * radius, y, Math.sin(turn) * radius - 0.03];
    const [from, to] = [(i / 8) * Math.PI * 2, ((i + 1) / 8) * Math.PI * 2];
    return flat('head', color, [at(from, 0.38, 0.245), at(to, 0.38, 0.245), at(from, 0.5, 0.2), at(to, 0.5, 0.2), [0, 0.585, -0.03], [0, 0.38, -0.03]]);
  });
  const blade = (s: number): Prop => flat('head', s > 0 ? 'amarelo' : 'vermelho', [[s * 0.02, 0.67, -0.05], [s * 0.02, 0.69, -0.01], [s * 0.26, 0.68, -0.09], [s * 0.28, 0.71, -0.01], [s * 0.26, 0.675, -0.08], [s * 0.02, 0.665, -0.03]]);
  return [...gores, flat('head', 'vermelho', [[-0.17, 0.375, -0.2], [0.17, 0.375, -0.2], [-0.12, 0.36, -0.4], [0.12, 0.36, -0.4], [-0.17, 0.4, -0.2], [0.17, 0.4, -0.2], [0, 0.365, -0.43]]), turned('head', 'ferro', [[0.57, 0.016], [0.69, 0.016]], 0, -0.03, 5), ...loosen('spin', [0, 0.68, -0.03], [blade(1), blade(-1), turned('head', 'azul', [[0.68, 0.03], [0.725, 0.02]], 0, -0.03, 6)])];
};
const propeller = (): Prop[] => [...sheepBody(), ...face('nenhuma'), ...underHat(), ...propellerCap(), ...limbs()];

/** Moletom cinza com o capuz levantado. */
const hoodie = (): Prop[] => [
  flat('torso', 'moletom', [...ring(8, -0.06, 0.25, 0, 0.02), ...ring(8, 0.14, 0.295, 0, 0.02), ...ring(8, 0.44, 0.295, 0, 0.02), ...ring(8, 0.61, 0.18)]),
  flat('torso', 'moletom escuro', [...ring(8, -0.12, 0.225, 0, 0.02), ...ring(8, -0.03, 0.262, 0, 0.02)]),
  // Bolso canguru.
  flat('torso', 'moletom claro', plate([[-0.1, 0.2, -0.292], [0.1, 0.2, -0.292], [-0.17, 0.02, -0.27], [0.17, 0.02, -0.27], [-0.17, 0.08, -0.276], [0.17, 0.08, -0.276]], 0.06)),
  ...loosen('dangle', [0, 0.5, -0.27], both((s) => [flat('torso', 'branco', plate([[s * 0.05, 0.5, -0.275], [s * 0.065, 0.5, -0.275], [s * 0.055, 0.34, -0.31], [s * 0.07, 0.34, -0.31]], 0.02))])),
  // Capuz: o casco atrás, e a borda dando a volta no rosto.
  flat('head', 'moletom', [...ring(9, -0.04, 0.22, 0, 0.05), ...ring(9, 0.2, 0.265, 0, 0.05), ...ring(9, 0.42, 0.24, 0, 0.04), ...ring(8, 0.56, 0.13, 0, 0.02), [0, 0.4, 0.33], [0, 0.25, 0.33]]),
  horn('head', 'moletom escuro', [[-0.09, -0.06, -0.2, 0.05], [-0.2, 0.06, -0.17, 0.055], [-0.235, 0.28, -0.16, 0.055], [-0.17, 0.46, -0.17, 0.055], [0, 0.535, -0.18, 0.055], [0.17, 0.46, -0.17, 0.055], [0.235, 0.28, -0.16, 0.055], [0.2, 0.06, -0.17, 0.055], [0.09, -0.06, -0.2, 0.05]], 6),
];
const meenor = (): Prop[] => dye([
  ...hoodie(), ...skull(), ...both((s) => eye(s)),
  // Sobrancelha grossa, franja curta e a pintinha.
  ...both((s) => [flat('head', 'preto', plate([[s * 0.045, 0.335, -0.335], [s * 0.185, 0.35, -0.32], [s * 0.045, 0.362, -0.33], [s * 0.185, 0.37, -0.315]], 0.04))]),
  hide('head', 'lã', sides((s): Vec[] => [[s * 0.16, 0.4, -0.24], [s * 0.14, 0.47, -0.22], [s * 0.05, 0.385, -0.315], [s * 0.1, 0.45, -0.12]])),
  flat('head', 'bronze escuro', square(0.07, 0.03, -0.47, 0.01, 0.01)),
  ...teamed([flat('torso', 'branco', [...ring(8, 0.5, 0.272, 0, 0.02), ...ring(8, 0.56, 0.23, 0, 0.01)])]),
  ...sleeves('moletom'), ...pants('jeans'),
], 'caramelo');

const cook = (): Prop[] => dye([
  ...sheepBody(), ...face(), ...underHat(),
  flat('torso', 'branco', plate([[-0.15, 0.44, -0.33], [0.15, 0.44, -0.33], [-0.22, 0.1, -0.36], [0.22, 0.1, -0.36], [-0.18, -0.14, -0.3], [0.18, -0.14, -0.3]], 0.1)),
  flat('torso', 'vermelho', plate([[-0.09, 0.14, -0.368], [0.09, 0.14, -0.368], [-0.09, 0.02, -0.36], [0.09, 0.02, -0.36]], 0.04)),
  turned('head', 'branco', [[0.37, 0.215], [0.56, 0.215]]),
  ...loosen('sway', [0, 0.54, -0.03], [turned('head', 'tinta branca', [[0.53, 0.22], [0.64, 0.285], [0.72, 0.25], [0.77, 0.14]])]),
  ...limbs(),
], 'branca');

const pirate = (): Prop[] => dye([
  flat('torso', 'azul escuro', TRUNK),
  flat('torso', 'tinta branca', plate([[-0.08, 0.52, -0.25], [0.08, 0.52, -0.25], [-0.11, 0.1, -0.285], [0.11, 0.1, -0.285]], 0.05)),
  flat('torso', 'couro', [...ring(8, 0.06, 0.28, 0, 0.02), ...ring(8, 0.14, 0.287, 0, 0.02)]), flat('torso', 'ouro', square(0, 0.1, -0.285, 0.05, 0.05)),
  tail(), ...bandana(), ...skull(), ...both(ear), ...eye(-1, 'bravo'),
  flat('head', 'preto', square(0.11, 0.275, -0.335, 0.07, 0.06)), flat('head', 'preto', plate([[0.17, 0.33, -0.31], [0.17, 0.31, -0.31], [-0.18, 0.4, -0.24], [-0.18, 0.375, -0.24]], 0.02)),
  beard(0.3), hide('head', 'pelo', [...ring(6, 0.2, 0.16, 0, 0.04), ...ring(6, 0.4, 0.15, 0, 0)]),
  // Chapéu de aba dobrada, com caveira.
  turned('head', 'preto', [[0.38, 0.22], [0.56, 0.18]]),
  flat('head', 'preto', [[-0.36, 0.5, -0.1], [0.36, 0.5, -0.1], [-0.3, 0.4, -0.22], [0.3, 0.4, -0.22], [0, 0.68, -0.25], [-0.16, 0.62, -0.23], [0.16, 0.62, -0.23], [0, 0.4, -0.27]]),
  flat('head', 'ouro', plate([[-0.3, 0.4, -0.235], [0.3, 0.4, -0.235], [-0.3, 0.42, -0.235], [0.3, 0.42, -0.235]], 0.05)),
  flat('head', 'branco', plate([[-0.05, 0.55, -0.275], [0.05, 0.55, -0.275], [-0.05, 0.49, -0.28], [0.05, 0.49, -0.28], [-0.028, 0.455, -0.28], [0.028, 0.455, -0.28]], 0.05)),
  ...both((s) => [flat('head', 'preto', square(s * 0.022, 0.515, -0.29, 0.012, 0.014))]),
  ...sleeves('azul escuro'), ...pants('couro'),
], 'grisalha');

const astronaut = (): Prop[] => dye([
  flat('torso', 'branco', [...ring(8, -0.1, 0.24, 0, 0.02), ...ring(8, 0.14, 0.3, 0, 0.02), ...ring(8, 0.46, 0.3, 0, 0.02), ...ring(8, 0.6, 0.2)]),
  flat('torso', 'cinza', [[-0.18, 0.02, 0.28], [0.18, 0.02, 0.28], [-0.18, 0.5, 0.28], [0.18, 0.5, 0.28], [-0.16, 0.04, 0.44], [0.16, 0.04, 0.44], [-0.16, 0.48, 0.44], [0.16, 0.48, 0.44]]),
  flat('torso', 'grafite', square(0, 0.26, -0.3, 0.1, 0.07)), ...loosen('blinker', [-0.05, 0.28, -0.31], [flat('torso', 'vermelho', square(-0.05, 0.28, -0.315, 0.024, 0.024))]), flat('torso', 'verde', square(0.01, 0.28, -0.315, 0.02, 0.02)), flat('torso', 'amarelo', square(0.06, 0.28, -0.315, 0.02, 0.02)),
  ...bandana(), ...skull(), ...both((s) => eye(s, 'nenhuma')),
  // Capacete aberto na frente, com a viseira levantada.
  flat('head', 'branco', [...ring(9, -0.06, 0.24, 0, 0.06), ...ring(9, 0.2, 0.3, 0, 0.06), ...ring(9, 0.44, 0.27, 0, 0.05), ...ring(8, 0.6, 0.14, 0, 0.04)]),
  horn('head', 'cinza', [[-0.12, -0.07, -0.19, 0.04], [-0.25, 0.08, -0.17, 0.04], [-0.27, 0.3, -0.16, 0.04], [-0.17, 0.48, -0.17, 0.04], [0, 0.54, -0.18, 0.04], [0.17, 0.48, -0.17, 0.04], [0.27, 0.3, -0.16, 0.04], [0.25, 0.08, -0.17, 0.04], [0.12, -0.07, -0.19, 0.04]], 5),
  flat('head', 'tela', [[-0.18, 0.5, -0.22], [0.18, 0.5, -0.22], [-0.14, 0.62, -0.1], [0.14, 0.62, -0.1], [-0.14, 0.54, -0.31], [0.14, 0.54, -0.31], [0, 0.66, -0.2]]),
  ...limbs('branco'),
], 'branca');

const viking = (): Prop[] => dye([
  ...fleece(), ...bandana(),
  flat('torso', 'couro', plate([[-0.26, 0.5, -0.3], [-0.18, 0.54, -0.3], [0.18, 0.02, -0.37], [0.26, 0.06, -0.36]], 0.05)), flat('torso', 'ferro', square(0, 0.28, -0.37, 0.05, 0.05)),
  ...skull(), ...both((s) => eye(s, 'bravo')), ...underHat(),
  turned('head', 'ferro', [[0.35, 0.235], [0.46, 0.215], [0.58, 0.1]]), turned('head', 'bronze escuro', [[0.34, 0.245], [0.39, 0.242]]),
  flat('head', 'bronze escuro', plate([[-0.02, 0.4, -0.29], [0.02, 0.4, -0.29], [-0.016, 0.2, -0.35], [0.016, 0.2, -0.35]], 0.03)),
  ...horns(curl), beard(0.34),
  ...both((s) => [horn('head', 'laranja', [[s * 0.09, 0.02, -0.4, 0.035], [s * 0.1, -0.1, -0.38, 0.032], [s * 0.1, -0.2, -0.36, 0.024], [s * 0.1, -0.26, -0.36, 0]], 3)]),
  ...limbs(),
], 'caramelo');

/** Chapéu de couro de aba virada, com as estrelas. */
const star = (x: number, y: number): Prop[] => [0, 1].map((turn) => flat('head', 'ouro', plate(Array.from({ length: 3 }, (_, i): Vec => {
  const angle = (i / 3) * Math.PI * 2 + Math.PI / 2 + turn * Math.PI;
  return [x + Math.cos(angle) * 0.045, y + Math.sin(angle) * 0.045, -0.262 + Math.abs(x) * 0.25];
}), 0.03)));
const cangaceiro = (): Prop[] => dye([
  flat('torso', 'papelão', TRUNK),
  ...both((s) => [flat('torso', 'couro', plate([[s * 0.24, 0.5, -0.24], [s * 0.15, 0.53, -0.24], [-s * 0.16, 0.04, -0.29], [-s * 0.23, 0.08, -0.28]], 0.05))]),
  ...[-0.14, -0.07, 0.07, 0.14].map((x) => flat('torso', 'ouro', square(x, 0.28 + Math.abs(x) * 1.1, -0.3, 0.014, 0.026))),
  flat('torso', 'couro', [...ring(8, 0.0, 0.265, 0, 0.02), ...ring(8, 0.08, 0.275, 0, 0.02)]),
  tail(), ...bandana(), ...bareHead('bravo'), beard(0.18),
  turned('head', 'couro', [[0.36, 0.21], [0.52, 0.17], [0.55, 0.12]]),
  flat('head', 'couro', plate([[-0.36, 0.42, -0.14], [0.36, 0.42, -0.14], [-0.28, 0.6, -0.17], [0.28, 0.6, -0.17], [-0.12, 0.7, -0.2], [0.12, 0.7, -0.2], [0, 0.39, -0.27]], 0.05)),
  flat('head', 'bronze', plate([[-0.3, 0.4, -0.2], [0.3, 0.4, -0.2], [0, 0.385, -0.285], [-0.3, 0.425, -0.2], [0.3, 0.425, -0.2], [0, 0.41, -0.285]], 0.03)),
  ...[-0.16, 0, 0.16].flatMap((x) => star(x, 0.55)),
  ...sleeves('papelão'), ...pants('couro'),
], 'caramelo');

const dj = (): Prop[] => dye([
  ...sheepBody(), ...skull(), ...shades('preto'), ...fluffyHead(),
  ...both((s) => [
    flat('head', 'vermelho', [...sides((k): Vec[] => [[s * 0.22, 0.28 + k * 0.1, -0.1], [s * 0.22, 0.28 + k * 0.1, 0.08], [s * 0.31, 0.28 + k * 0.08, -0.08], [s * 0.31, 0.28 + k * 0.08, 0.06]]), [s * 0.31, 0.28, -0.1], [s * 0.31, 0.28, 0.08]]),
    horn('head', 'preto', [[s * 0.25, 0.36, 0, 0.03], [s * 0.27, 0.52, 0, 0.03], [s * 0.16, 0.65, 0, 0.03], [0, 0.69, 0, 0.03]], 4),
  ]),
  ...loosen('dangle', [0, 0.5, -0.2], [
    horn('torso', 'ouro', [[-0.2, 0.5, -0.2, 0.02], [-0.14, 0.34, -0.34, 0.02], [0, 0.22, -0.38, 0.02], [0.14, 0.34, -0.34, 0.02], [0.2, 0.5, -0.2, 0.02]], 4),
    flat('torso', 'ouro', square(0, 0.16, -0.4, 0.055, 0.055)),
  ]),
  ...limbs(),
], 'escura');

const pajamas = (): Prop[] => dye([
  coat('tela'),
  ...[0.04, 0.2, 0.36].map((y) => flat('torso', 'branco', [...ring(8, y, 0.274 + (y === 0.04 ? -0.02 : 0.008), 0, 0.02), ...ring(8, y + 0.06, 0.28, 0, 0.02)])),
  ...bandana(), ...face('tédio'), ...underHat(), ...nightcap('tela', 'branco'),
  // Máscara de dormir empurrada pra testa.
  flat('head', 'rosa', plate([[-0.17, 0.4, -0.29], [0.17, 0.4, -0.29], [-0.16, 0.33, -0.33], [0.16, 0.33, -0.33]], 0.05)),
  ...limbs('tela'),
], 'clara');

const wizard = (): Prop[] => dye([
  flat('torso', 'azul escuro', [...ring(8, -0.2, 0.31, 0, 0.02), ...ring(8, 0.12, 0.28, 0, 0.02), ...ring(8, 0.42, 0.28, 0, 0.02), ...ring(8, 0.6, 0.16)]),
  flat('torso', 'ouro', [...ring(8, 0.1, 0.287, 0, 0.02), ...ring(8, 0.15, 0.287, 0, 0.02)]),
  ...[[-0.12, 0.3], [0.13, 0.36], [0.1, 0.0], [-0.14, -0.04]].map(([x, y]) => flat('torso', 'amarelo', plate([[x - 0.025, y, -0.29], [x + 0.025, y, -0.29], [x, y + 0.035, -0.29], [x, y - 0.035, -0.29]], 0.04))),
  ...bandana(), ...bareHead(), ...horns((s) => goatHorns(s).slice(0, 3)),
  flat('head', 'branco', [...sides((s): Vec[] => [[s * 0.1, 0.02, -0.42], [s * 0.12, 0.04, -0.24], [s * 0.07, -0.28, -0.42]]), [0, -0.46, -0.42], [0, -0.2, -0.3]]),
  turned('head', 'azul escuro', [[0.4, 0.34], [0.43, 0.33]]), turned('head', 'ouro', [[0.43, 0.2], [0.48, 0.19]]),
  ...loosen('sway', [0, 0.45, -0.03], [horn('head', 'azul escuro', [[0, 0.43, -0.03, 0.2], [0, 0.62, -0.02, 0.13], [0.03, 0.78, 0.02, 0.07], [0.1, 0.9, 0.08, 0.03], [0.14, 0.93, 0.12, 0]], 8)]),
  ...limbs('azul escuro'),
], 'grisalha');

const golden = (): Prop[] => dye([
  ...sheepBody(), ...face('nenhuma'), ...fluffyHead(),
  turned('head', 'ouro', [[0.6, 0.12], [0.67, 0.13]], 0, -0.04, 6),
  ...Array.from({ length: 4 }, (_, i): Prop => {
    const angle = (i / 4) * Math.PI * 2 - Math.PI / 2;
    return turned('head', i % 2 ? 'vermelho' : 'ouro', [[0.66, 0.03], [0.76, 0.004]], Math.cos(angle) * 0.1, Math.sin(angle) * 0.1 - 0.04, 4);
  }),
  // Faíscas girando em volta da coroa.
  ...loosen('spin', [0, 0.72, -0.04], [-1, 1].map((s) => flat('head', 'branco', [[s * 0.26, 0.76, -0.04], [s * 0.26, 0.68, -0.04], [s * 0.285, 0.72, -0.04], [s * 0.235, 0.72, -0.04], [s * 0.26, 0.72, -0.015], [s * 0.26, 0.72, -0.065]]))),
  ...limbs(),
], 'dourada');

/** Segunda leva de bichos: fantasia por cima do mesmo corpo. */
export const COSTUMES = {
  bééphomet: beephomet,
  'cabrito jogador': player,
  'ovelha de natal': christmas,
  'cordeiro crente': believer,
  'ovelha da hélice': propeller,
  méénor: meenor,
  'ovelha cozinheira': cook,
  'bode pirata': pirate,
  'ovelha astronauta': astronaut,
  'carneiro viking': viking,
  'bode cangaceiro': cangaceiro,
  'ovelha dj': dj,
  'ovelha de pijama': pajamas,
  'bode mago': wizard,
  'ovelha dourada': golden,
} satisfies Record<string, () => Prop[]>;
