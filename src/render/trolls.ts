import { CHARACTERS } from '../sim/characters';
import { BONES, type Bone } from './bones';
import { ball, both, eyes, model, slab, tube, wedge, type Prop, type Vec } from './trollShapes';
import { sheep } from './trollSheep';

export interface Troll {
  /** Roupa usada por baixo. */
  skin: number;
  scale?: Partial<Record<Bone, Vec>>;
  /** Partes do corpo que a fantasia substitui. */
  hide?: readonly Bone[];
  props?: () => Prop[];
}

const LIMBS = { arms: ['armLeft', 'armRight'], legs: ['legLeft', 'legRight'] } as const;
const ARMS_AND_LEGS = [...LIMBS.arms, ...LIMBS.legs];

/** Boné de hélice, pra cabeça enorme. */
const propellerCap = (): Prop[] => [
  tube('head', 'vermelho', [[0.5, 1.04], [0.46, 1.18], [0.28, 1.3], [0.06, 1.34]], [0, 0, 0], 10),
  wedge('head', 'azul', [[-0.3, 1.06, -0.36], [0.3, 1.06, -0.36], [-0.22, 1.05, -0.82], [0.22, 1.05, -0.82], [-0.3, 1.13, -0.36], [0.3, 1.13, -0.36]]),
  tube('head', 'amarelo', [[0.05, 1.32], [0.03, 1.46]]),
  slab('head', 'azul', [0.56, 0.02, 0.12], [0, 1.45, 0], 0.01, [0, 0.5, 0]),
  slab('head', 'amarelo', [0.12, 0.02, 0.56], [0, 1.445, 0], 0.01, [0, 0.5, 0]),
];

const muscles = (): Prop[] => [
  wedge('torso', 'bronze', [[-0.4, 0.56, -0.14], [0.4, 0.56, -0.14], [-0.4, 0.56, 0.16], [0.4, 0.56, 0.16], [-0.44, 0.4, 0], [0.44, 0.4, 0], [-0.2, 0.04, -0.12], [0.2, 0.04, -0.12], [-0.2, 0.04, 0.12], [0.2, 0.04, 0.12]]),
  tube('torso', 'bronze escuro', [[0.15, 0.52], [0.12, 0.66]]),
  ...both((side) => [
    ball('torso', 'bronze', [0.2, 0.13, 0.11], [side * 0.18, 0.4, -0.13]),
    ball('torso', 'bronze escuro', [0.02, 0.02, 0.012], [side * 0.22, 0.36, -0.238], 0),
    ball('torso', 'bronze', [0.2, 0.1, 0.13], [side * 0.22, 0.57, 0.02]),
    ...[0.23, 0.14, 0.06].map((y) => ball('torso', 'bronze escuro', [0.07, 0.042, 0.05], [side * 0.075, y, -0.125])),
  ]),
  slab('torso', 'vermelho', [0.46, 0.14, 0.3], [0, -0.06, 0], 0.04),
  ...LIMBS.arms.flatMap((bone) => [
    ball(bone, 'bronze', [0.17, 0.16, 0.17], [0, -0.02, 0]),
    ball(bone, 'bronze', [0.15, 0.17, 0.17], [0, -0.22, -0.03]),
    ball(bone, 'bronze escuro', [0.1, 0.17, 0.1], [0, -0.43, 0]),
    ball(bone, 'bronze', [0.1, 0.1, 0.1], [0, -0.6, 0]),
    tube(bone, 'branco', [[0.1, -0.54], [0.1, -0.48]]),
  ]),
  ...LIMBS.legs.flatMap((bone) => [
    tube(bone, 'vermelho', [[0.11, -0.2], [0.13, 0.04]]),
    tube(bone, 'bronze', [[0.045, -0.6], [0.07, -0.42], [0.06, -0.15]]),
    slab(bone, 'branco', [0.14, 0.09, 0.24], [0, -0.665, -0.04], 0.04),
  ]),
];

/** Boneco de palito de caderno: traço preto e uma cara redonda. */
const stickman = (): Prop[] => [
  tube('torso', 'preto', [[0.035, -0.04], [0.035, 0.62]], [0, 0, 0], 6),
  slab('torso', 'preto', [0.54, 0.06, 0.06], [0, 0.5, 0], 0.02),
  ...ARMS_AND_LEGS.flatMap((bone) => [tube(bone, 'preto', [[0.032, -0.62], [0.032, 0.02]], [0, 0, 0], 6)]),
  ...LIMBS.arms.map((bone) => ball(bone, 'preto', 0.055, [0, -0.63, 0])),
  ...LIMBS.legs.map((bone) => slab(bone, 'preto', [0.07, 0.05, 0.2], [0, -0.665, -0.06], 0.02)),
  tube('head', 'preto', [[0.29, -0.055], [0.29, 0.055]], [0, 0, 0], 16),
  tube('head', 'branco', [[0.25, -0.065], [0.25, 0.065]], [0, 0, 0], 16),
].map((prop, i, all) => {
  // Os dois discos da cara ficam em pé, virados pra frente.
  if (i >= all.length - 2) prop.geometry.rotateX(Math.PI / 2).translate(0, 0.3, 0);
  return prop;
}).concat(
  both((side) => [ball('head', 'preto', [0.03, 0.045, 0.015], [side * 0.09, 0.36, -0.068])]),
  Array.from({ length: 7 }, (_, i) => {
    const a = Math.PI * (0.2 + (i / 6) * 0.6);
    return ball('head', 'preto', [0.028, 0.018, 0.012], [Math.cos(a) * 0.15, 0.33 - Math.sin(a) * 0.15, -0.068], 0);
  }),
);

const boxHead = (): Prop[] => [
  model('head', 'caixa', [0, 0, 0]),
  ...both((side) => [
    slab('head', 'preto', [0.14, 0.15, 0.03], [side * 0.15, 0.26, -0.305], 0.01),
    ball('head', 'amarelo', [0.032, 0.042, 0.012], [side * 0.14, 0.33, -0.322]),
  ]),
  ...[-0.12, -0.04, 0.04, 0.12].map((x, i) => slab('head', 'preto', [0.085, 0.03, 0.02], [x, 0.14 + (i % 2) * 0.03, -0.305], 0.01, [0, 0, i % 2 ? -0.5 : 0.5])),
  model('torso', 'caixa', [0, 0, 0.02], [1.02, 0.86, 0.72]),
];

const mirrored = (make: (x: number, z: number) => Vec[]): Vec[] => [-1, 1].flatMap((x) => [-1, 1].flatMap((z) => make(x, z)));

/** Fatia: a parte reta, e o topo redondo que sobra pros lados. */
const slice = (half: number, bottom: number, top: number, depth: number): Vec[] =>
  mirrored((x, z) => [[x * half, bottom, z * depth], [x * half, top, z * depth]]);
const loafTop = (half: number, bottom: number, top: number, depth: number): Vec[] =>
  mirrored((x, z) => [[x * half * 0.86, bottom, z * depth], [x * half, bottom + 0.1, z * depth], [x * half * 0.9, top - 0.09, z * depth], [x * half * 0.55, top, z * depth]]);

const bread = (): Prop[] => [
  wedge('head', 'crosta', slice(0.29, 0, 0.46, 0.13)),
  wedge('head', 'crosta', loafTop(0.37, 0.36, 0.72, 0.13)),
  wedge('head', 'miolo', slice(0.24, 0.05, 0.46, 0.142)),
  wedge('head', 'miolo', loafTop(0.31, 0.41, 0.67, 0.142)),
  ...eyes(0.4, -0.15, 0.13, 0.085),
  ...both((side) => [ball('head', 'rosa', [0.06, 0.035, 0.015], [side * 0.2, 0.28, -0.145])]),
  wedge('head', 'vermelho', [[-0.09, 0.27, -0.15], [0.09, 0.27, -0.15], [-0.055, 0.19, -0.15], [0.055, 0.19, -0.15], [0, 0.17, -0.15], [0, 0.25, -0.12]]),
  // Manteiga derretendo na testa.
  slab('head', 'amarelo', [0.18, 0.12, 0.06], [0.14, 0.55, -0.14], 0.03, [0, 0, 0.3]),
  ball('head', 'amarelo', [0.03, 0.06, 0.02], [0.08, 0.54, -0.155]),
];

const coneHead = (): Prop[] => [
  model('head', 'cone', [0, -0.03, 0], [1.08, 0.98, 1.08]),
  ...eyes(0.27, -0.215, 0.08, 0.08),
  ball('head', 'preto', [0.06, 0.035, 0.02], [0, 0.14, -0.285]),
];

const fridge = (): Prop[] => [
  model('torso', 'geladeira', [0, -0.3, 0.03]),
  slab('torso', 'vermelho', [0.1, 0.1, 0.02], [-0.24, 0.5, -0.29], 0.01, [0, 0, 0.3]),
  slab('torso', 'amarelo', [0.12, 0.16, 0.012], [0.25, 0.42, -0.29], 0.01, [0, 0, -0.12]),
  slab('torso', 'verde', [0.07, 0.07, 0.02], [0.14, 0.58, -0.29], 0.01),
  slab('torso', 'branco', [0.15, 0.2, 0.012], [0.22, 0.12, -0.29], 0.01, [0, 0, 0.1]),
  slab('torso', 'azul', [0.1, 0.06, 0.016], [0.22, 0.2, -0.295], 0.01, [0, 0, 0.1]),
  // Pinguim de geladeira, que mora em cima dela.
  ball('head', 'preto', [0.07, 0.1, 0.06], [0.3, 0.16, 0.1]),
  ball('head', 'branco', [0.05, 0.075, 0.04], [0.3, 0.145, 0.07]),
  ball('head', 'preto', 0.055, [0.3, 0.27, 0.1]),
  wedge('head', 'laranja', [[0.28, 0.265, 0.06], [0.32, 0.265, 0.06], [0.3, 0.255, 0], [0.3, 0.28, 0.06]]),
];

const tvHead = (): Prop[] => [
  model('head', 'televisao', [0, 0, 0.03]),
  model('head', 'antena', [0, 0.6, 0.02], 1.3),
  slab('head', 'tela', [0.45, 0.35, 0.02], [0.1, 0.14, -0.222], 0.04),
  ...both((side) => [ball('head', 'preto', [0.035, 0.075, 0.012], [0.1 + side * 0.1, 0.36, -0.236])]),
  ...Array.from({ length: 7 }, (_, i) => {
    const a = Math.PI * (0.12 + (i / 6) * 0.76);
    return ball('head', 'preto', [0.03, 0.02, 0.012], [0.1 + Math.cos(a) * 0.14, 0.27 - Math.sin(a) * 0.08, -0.236], 0);
  }),
];

/** Cabeça e corpo mudam só por fora: o lugar de acertar é o mesmo de todo mundo. */
const LOOKS: Record<string, Troll> = {
  'ovelha emo': { skin: 4, hide: BONES, props: sheep },
  cabeção: { skin: 2, scale: { head: [2, 2, 2] }, props: propellerCap },
  cabecinha: {
    skin: 9,
    scale: { head: [0.4, 0.4, 0.4], torso: [1.2, 1, 1.2], armLeft: [1.2, 1, 1.2], armRight: [1.2, 1, 1.2] },
    props: () => both((side) => [wedge('torso', 'vermelho', [[0, 0.56, -0.27], [0, 0.5, -0.27], [side * 0.13, 0.6, -0.27], [side * 0.13, 0.46, -0.27], [side * 0.07, 0.53, -0.31]])]),
  },
  bombado: { skin: 5, scale: { head: [0.72, 0.72, 0.72] }, hide: ['torso', ...ARMS_AND_LEGS], props: muscles },
  palito: { skin: 16, hide: BONES, props: stickman },
  'caixa de papelão': { skin: 1, hide: ['head'], props: boxHead },
  'pão de forma': { skin: 12, hide: ['head'], props: bread },
  cone: { skin: 9, hide: ['head'], props: coneHead },
  geladeira: { skin: 6, props: fridge },
  televisão: { skin: 17, hide: ['head'], props: tvHead },
};

export function trollOf(character: number): Troll | undefined {
  return LOOKS[CHARACTERS[character]];
}
