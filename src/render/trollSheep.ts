import { seeded } from '../pieces/geometry';
import { ball, both, tube, wedge, type Prop, type Vec } from './trollShapes';
import type { Color } from './palette';

const WOOL: readonly Color[] = ['roxo', 'roxo escuro', 'roxo', 'roxo claro'];
const PUFFS = 46;
const BODY: Vec = [0.37, 0.37, 0.33];

/** Tufos espalhados por igual em volta do corpo, cada um de um tamanho e tom. */
function wool(): Prop[] {
  const random = seeded(67);
  return Array.from({ length: PUFFS }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / PUFFS;
    const around = i * Math.PI * (3 - Math.sqrt(5));
    const ring = Math.sqrt(1 - y * y);
    const at: Vec = [Math.cos(around) * ring * BODY[0], 0.29 + y * BODY[1], 0.04 + Math.sin(around) * ring * BODY[2]];
    return ball('torso', WOOL[i % WOOL.length], 0.1 + random() * 0.035, at, 0);
  });
}

/** Mecha da franja: três pontos de uma ponta à outra, com a grossura de cada um. */
function strand(color: Color, path: readonly (readonly [...Vec, number])[]): Prop[] {
  return path.slice(1).map(([x1, y1, z1, r1], i) => {
    const [x0, y0, z0, r0] = path[i];
    const corners = ([[x0, y0, z0, r0], [x1, y1, z1, r1]] as const).flatMap(([x, y, z, r]): Vec[] => [[x - r, y, z], [x + r, y, z], [x, y + r, z], [x, y - r, z], [x, y, z - r * 0.55], [x, y, z + r * 0.55]]);
    return wedge('head', color, corners);
  });
}

/** Colar de contas em volta do pescoço. */
const necklace = (): Prop[] =>
  Array.from({ length: 13 }, (_, i) => {
    const a = (i / 12) * Math.PI;
    return ball('head', i % 2 ? 'violeta' : 'lilás', 0.026, [Math.cos(a) * 0.19, 0.06 - Math.sin(a) * 0.1, -0.1 - Math.sin(a) * 0.18], 0);
  });

/** All Star roxo de ponta branca, com a canela de fora. */
const sneaker = (bone: 'legLeft' | 'legRight'): Prop[] => [
  tube(bone, 'pele', [[0.062, -0.5], [0.075, 0.04]]),
  tube(bone, 'lilás', [[0.1, -0.6], [0.085, -0.44]], [0, 0, 0.02]),
  tube(bone, 'branco', [[0.09, -0.46], [0.09, -0.43]], [0, 0, 0.02]),
  ball(bone, 'lilás', [0.1, 0.08, 0.15], [0, -0.585, -0.05]),
  ball(bone, 'branco', [0.095, 0.06, 0.08], [0, -0.6, -0.155]),
  tube(bone, 'branco', [[0.118, -0.665], [0.118, -0.625]], [0, 0, -0.02]),
  ...[-0.52, -0.485].map((y) => ball(bone, 'branco', [0.05, 0.01, 0.02], [0, y, -0.075], 0)),
];

const arm = (bone: 'armLeft' | 'armRight'): Prop[] => [
  ball(bone, 'roxo', 0.13, [0, -0.04, 0], 1),
  tube(bone, 'pele', [[0.055, -0.56], [0.07, -0.06]]),
  tube(bone, 'roxo escuro', [[0.074, -0.5], [0.074, -0.43]]),
  ball(bone, 'violeta', 0.018, [0, -0.465, -0.074], 0),
  ball(bone, 'pele sombra', [0.075, 0.09, 0.075], [0, -0.6, 0]),
];

export const sheep = (): Prop[] => [
  ball('torso', 'roxo escuro', BODY, [0, 0.29, 0.04]),
  ...wool(),
  // Roupinha de pet na cor do time, com a lã sobrando em cima e embaixo.
  { ...tube('torso', 'branco', [[0.43, 0.14], [0.475, 0.24], [0.475, 0.35], [0.43, 0.45]], [0, 0, 0.04], 12), team: true },
  ...sneaker('legLeft'),
  ...sneaker('legRight'),
  ...arm('armLeft'),
  ...arm('armRight'),
  // Crânio e focinho caído.
  ball('head', 'pele', [0.2, 0.22, 0.19], [0, 0.24, -0.06], 2),
  ball('head', 'pele', [0.155, 0.15, 0.2], [0, 0.11, -0.2], 2),
  ...both((side) => [
    ball('head', 'pele sombra', [0.018, 0.012, 0.014], [side * 0.05, 0.13, -0.392], 0),
    wedge('head', 'pele', [[side * 0.17, 0.3, 0], [side * 0.17, 0.22, 0], [side * 0.33, 0.21, 0.02], [side * 0.3, 0.31, 0.05], [side * 0.27, 0.27, -0.05]]),
    wedge('head', 'rosa', [[side * 0.2, 0.275, -0.035], [side * 0.2, 0.245, -0.035], [side * 0.29, 0.235, -0.04], [side * 0.27, 0.275, -0.052]]),
    ball('head', 'branco', [0.078, 0.085, 0.05], [side * 0.095, 0.25, -0.225], 2),
    ball('head', 'lilás', [0.048, 0.054, 0.02], [side * 0.092, 0.245, -0.268], 1),
    ball('head', 'preto', [0.027, 0.032, 0.014], [side * 0.09, 0.245, -0.285], 1),
    ball('head', 'branco', 0.011, [side * 0.09 - 0.016, 0.262, -0.297], 0),
    ball('head', 'pele sombra', [0.086, 0.03, 0.058], [side * 0.095, 0.315, -0.22], 1),
  ]),
  // A boca é um risco desanimado.
  ball('head', 'pele sombra', [0.055, 0.008, 0.012], [0, 0.045, -0.375], 0),
  // Cabelo liso atrás, e a franja que vem da direita e tampa um olho.
  ball('head', 'roxo escuro', [0.245, 0.23, 0.2], [0, 0.31, 0.04], 1),
  ball('head', 'roxo escuro', [0.2, 0.22, 0.12], [0, 0.14, 0.13], 1),
  ...strand('roxo escuro', [[0.19, 0.4, -0.1, 0.09], [0.02, 0.43, -0.2, 0.11], [-0.15, 0.31, -0.27, 0.1], [-0.2, 0.1, -0.25, 0.025]]),
  ...strand('roxo', [[0.14, 0.45, -0.1, 0.07], [-0.02, 0.43, -0.24, 0.08], [-0.11, 0.27, -0.31, 0.07], [-0.12, 0.1, -0.3, 0.018]]),
  ...strand('lilás', [[0.08, 0.47, -0.14, 0.03], [-0.04, 0.42, -0.295, 0.03], [-0.09, 0.28, -0.365, 0.024], [-0.09, 0.15, -0.35, 0.008]]),
  ...strand('roxo escuro', [[0.22, 0.38, -0.06, 0.06], [0.24, 0.22, -0.11, 0.05], [0.22, 0.04, -0.13, 0.016]]),
  ...necklace(),
];
