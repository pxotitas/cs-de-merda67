import { CHARACTERS } from '../sim/characters';
import { BONES, type Bone } from './bones';
import { FLOCK_LOOKS } from './flock';
import { both, eyes, slab, wedge, type Prop, type Vec } from './trollShapes';

/**
 * Fantasia: a roupa vem pintada em public/characters/trolls.webp, no mesmo molde dos outros bonecos.
 * Aqui ficam só as proporções e o que sai pra fora do corpo.
 */
export interface Troll {
  scale?: Partial<Record<Bone, Vec>>;
  /** Partes do corpo que a fantasia substitui. */
  hide?: readonly Bone[];
  props?: () => Prop[];
}

const limbs = (arms: Vec, legs: Vec) => ({ armLeft: arms, armRight: arms, legLeft: legs, legRight: legs });

/** Frente da cabeça sem escala. */
const FACE = -0.267;

const sheep = (): Prop[] => [
  // Focinho.
  slab('head', 'pele', [0.3, 0.2, 0.14], [0, 0.02, FACE - 0.06], 0.04),
  slab('head', 'pele sombra', [0.14, 0.018, 0.01], [0, 0.065, FACE - 0.13], 0),
  ...both((side) => [
    slab('head', 'pele sombra', [0.03, 0.025, 0.01], [side * 0.06, 0.15, FACE - 0.13], 0),
    slab('head', 'pele', [0.17, 0.11, 0.06], [side * 0.34, 0.22, 0.02], 0.03, [0, 0, side * -0.3]),
    slab('head', 'rosa', [0.11, 0.05, 0.02], [side * 0.34, 0.25, -0.015], 0, [0, 0, side * -0.3]),
  ]),
  // Franja que cai por cima de um olho.
  slab('head', 'roxo escuro', [0.56, 0.12, 0.08], [0, 0.45, FACE - 0.01], 0.03),
  slab('head', 'roxo escuro', [0.3, 0.26, 0.07], [0.14, 0.22, FACE - 0.02], 0.03),
  slab('head', 'roxo', [0.09, 0.32, 0.03], [0.1, 0.2, FACE - 0.05], 0.01),
  slab('head', 'roxo escuro', [0.58, 0.1, 0.5], [0, 0.49, 0.02], 0.04),
];

const bigBaby = (): Prop[] => [
  // Chupeta.
  slab('head', 'azul', [0.3, 0.16, 0.05], [0, 0.11, -0.46], 0.03),
  slab('head', 'branco', [0.12, 0.12, 0.05], [0, 0.13, -0.5], 0.02),
  slab('head', 'bronze escuro', [0.07, 0.12, 0.07], [0.04, 0.87, -0.05], 0.02, [0, 0, 0.3]),
  slab('head', 'bronze escuro', [0.07, 0.1, 0.07], [0.0, 0.95, -0.05], 0.02, [0, 0, -0.6]),
];

/** Chapéu-coco do engravatado. */
const bowler = (): Prop[] => [
  slab('head', 'grafite', [0.5, 0.035, 0.5], [0, 0.31, 0], 0.01),
  slab('head', 'grafite', [0.34, 0.17, 0.34], [0, 0.34, 0], 0.06),
  slab('head', 'vermelho', [0.35, 0.04, 0.35], [0, 0.345, 0], 0.01),
];

const scarf = (): Prop[] =>
  [slab('torso', 'branco', [0.34, 0.13, 0.34], [0, 0.47, 0], 0.04), slab('torso', 'branco', [0.13, 0.3, 0.06], [0.08, 0.2, -0.17], 0.02)].map((prop) => ({ ...prop, team: true }));

const cartonFlaps = (): Prop[] => [
  ...both((side) => [slab('head', 'papelão', [0.24, 0.025, 0.5], [side * 0.42, 0.575, 0], 0, [0, 0, side * 0.5])]),
  slab('head', 'papelão', [0.5, 0.025, 0.2], [0, 0.565, 0.4], 0, [-0.5, 0, 0]),
];

const mirrored = (make: (x: number, z: number) => Vec[]): Vec[] => [-1, 1].flatMap((x) => [-1, 1].flatMap((z) => make(x, z)));

/** Fatia: a parte reta, e o topo redondo que sobra pros lados. */
const slice = (half: number, bottom: number, top: number, depth: number): Vec[] =>
  mirrored((x, z) => [[x * half, bottom, z * depth], [x * half, top, z * depth]]);
const loafTop = (half: number, bottom: number, top: number, depth: number): Vec[] =>
  mirrored((x, z) => [[x * half * 0.86, bottom, z * depth], [x * half, bottom + 0.08, z * depth], [x * half * 0.9, top - 0.07, z * depth], [x * half * 0.62, top, z * depth]]);

const bread = (): Prop[] => [
  wedge('head', 'crosta', slice(0.27, 0, 0.4, 0.16)),
  wedge('head', 'crosta', loafTop(0.35, 0.3, 0.62, 0.16)),
  wedge('head', 'miolo', slice(0.225, 0.045, 0.4, 0.172)),
  wedge('head', 'miolo', loafTop(0.3, 0.345, 0.575, 0.172)),
  ...eyes(0.25, -0.176, 0.12, 0.062),
  slab('head', 'vermelho', [0.14, 0.06, 0.02], [0, 0.13, -0.176], 0),
  slab('head', 'rosa', [0.07, 0.04, 0.02], [0.19, 0.18, -0.174], 0),
  slab('head', 'rosa', [0.07, 0.04, 0.02], [-0.19, 0.18, -0.174], 0),
  // Manteiga.
  slab('head', 'amarelo', [0.16, 0.12, 0.05], [0.12, 0.45, -0.18], 0.02),
];

const CONE = [['laranja', 0.17], ['branco', 0.13], ['laranja', 0.12], ['branco', 0.1], ['laranja', 0.12]] as const;
const CONE_BASE = 0.08;
const CONE_HEIGHT = CONE.reduce((sum, [, height]) => sum + height, 0);
/** Metade da largura do cone a cada altura. */
const coneHalf = (y: number) => 0.265 - (0.19 * (y - CONE_BASE)) / CONE_HEIGHT;

/** Cone de quatro lados, pra combinar com as cabeças quadradas. */
const cone = (): Prop[] => {
  let y = CONE_BASE;
  const steps = CONE.map(([color, height]) => {
    const ring = (at: number): Vec[] => mirrored((x, z) => [[x * coneHalf(at), at, z * coneHalf(at)]]);
    const step = wedge('head', color, [...ring(y), ...ring(y + height)]);
    y += height;
    return step;
  });
  return [slab('head', 'laranja', [0.68, 0.08, 0.68], [0, 0, 0], 0.03), ...steps, ...eyes(0.26, -0.232, 0.095, 0.055), slab('head', 'preto', [0.11, 0.035, 0.02], [0, 0.16, -0.252], 0)];
};

const penguin = (): Prop[] => [
  slab('head', 'preto', [0.13, 0.17, 0.11], [0.17, 0.53, 0.06], 0.03),
  slab('head', 'branco', [0.09, 0.11, 0.02], [0.17, 0.54, 0.0], 0),
  slab('head', 'laranja', [0.04, 0.025, 0.05], [0.17, 0.645, -0.02], 0),
  slab('head', 'laranja', [0.13, 0.02, 0.13], [0.17, 0.525, 0.05], 0),
];

const antenna = (): Prop[] => [
  slab('head', 'grafite', [0.2, 0.05, 0.14], [0, 0.555, 0.04], 0.02),
  ...both((side) => [
    slab('head', 'ferro', [0.025, 0.34, 0.025], [side * 0.03, 0.58, 0.04], 0, [0, 0, side * -0.5]),
    slab('head', 'vermelho', [0.05, 0.05, 0.05], [side * 0.195, 0.87, 0.04], 0.01),
  ]),
];

/** Cabeça e corpo mudam só por fora: o lugar de acertar é o mesmo de todo mundo. */
const LOOKS: Record<string, Troll> = {
  'ovelha emo': { scale: { torso: [1.3, 1, 1.45], ...limbs([0.8, 1, 0.8], [0.62, 1, 0.62]) }, props: sheep },
  bebezão: { scale: { head: [1.6, 1.6, 1.6], ...limbs([0.85, 0.9, 0.85], [0.95, 1, 0.95]) }, props: bigBaby },
  engravatado: { scale: { head: [0.58, 0.58, 0.58], torso: [1.4, 1, 1.3], ...limbs([1.15, 1, 1.15], [1, 1, 1]) }, props: bowler },
  bombado: { scale: { head: [0.78, 0.78, 0.78], torso: [1.42, 1, 1.3], ...limbs([1.4, 1, 1.4], [0.8, 1, 0.8]) } },
  palito: { scale: { torso: [0.26, 1, 0.34], ...limbs([0.42, 1, 0.42], [0.42, 1, 0.42]) }, props: scarf },
  'caixa de papelão': { scale: { head: [1.18, 1, 1.18], torso: [1.16, 1, 1.22] }, props: cartonFlaps },
  'pão de forma': { hide: ['head'], props: bread },
  cone: { hide: ['head'], props: cone },
  geladeira: { scale: { head: [1.22, 1, 1.2], torso: [1.22, 1, 1.6], ...limbs([0.75, 1, 0.75], [0.75, 1, 0.75]) }, props: penguin },
  televisão: { scale: { head: [1.36, 1.04, 1.08] }, props: antenna },
  ...Object.fromEntries(Object.entries(FLOCK_LOOKS).map(([name, props]) => [name, { hide: BONES, props }])),
};

export function trollOf(character: number): Troll | undefined {
  return LOOKS[CHARACTERS[character]];
}
