import type { Bone } from './bones';
import { ELBOW } from './body';
import { flat, hide, plate, ring, square, tuft } from './furry';
import type { Color } from './palette';
import { THIGH as KNEE } from './gait';
import { both, loosen, type Prop, type Vec } from './prop';

/** Em metros, a partir do quadril. */
export const BODY_WOOL: readonly [x: number, y: number, z: number, size: number][] = [
  [0, 0.04, -0.12, 0.2],
  [0, 0.3, -0.13, 0.22],
  [0, 0.22, 0.17, 0.2],
];
export const SIDE_WOOL: typeof BODY_WOOL = [
  [0.15, 0.08, -0.08, 0.19],
  [0.17, 0.33, -0.04, 0.19],
  [0.14, 0.09, 0.13, 0.19],
  [0.15, 0.36, 0.13, 0.18],
];
export const HEAD_WOOL: typeof BODY_WOOL = [
  [0, 0.5, -0.04, 0.15],
  [0, 0.45, 0.12, 0.17],
  [0, 0.24, 0.15, 0.18],
];
export const HEAD_SIDE_WOOL: typeof BODY_WOOL = [
  [0.13, 0.43, -0.06, 0.145],
  [0.15, 0.36, 0.1, 0.16],
];

export const wool = (bone: Bone, centers: typeof BODY_WOOL, pairs: typeof BODY_WOOL): Prop[] => {
  const one = ([x, y, z, size]: (typeof BODY_WOOL)[number], side: number) => tuft(bone, 'lã', [x * side, y, z], [size, size * 0.9, size]);
  return [...centers.map((each) => one(each, 1)), ...both((side) => pairs.map((each) => one(each, side)))];
};

/** Pálpebra: de tédio, de bravo, ou olho arregalado. */
type Lids = 'tédio' | 'bravo' | 'nenhuma';
const LID_DROP: Record<Exclude<Lids, 'nenhuma'>, number> = { tédio: 0, bravo: 0.035 };

const eyelid = (s: number, lids: Exclude<Lids, 'nenhuma'>): Prop => {
  const inner = 0.293 - LID_DROP[lids];
  return hide('head', 'focinho', plate([[s * 0.04, inner, -0.322], [s * 0.178, 0.293, -0.316], [s * 0.04, inner + 0.052, -0.312], [s * 0.178, 0.34, -0.306]], 0.08));
};

export const eye = (s: number, lids: Lids = 'tédio'): Prop[] => [
  flat('head', 'branco', square(s * 0.11, 0.272, -0.302, 0.058, lids === 'nenhuma' ? 0.066 : 0.05)),
  flat('head', 'preto', square(s * 0.1, 0.262, -0.312, lids === 'nenhuma' ? 0.034 : 0.025, lids === 'nenhuma' ? 0.048 : 0.04)),
  ...(lids === 'nenhuma' ? [] : [eyelid(s, lids)]),
  // Fechada só na piscada: o resto do tempo a altura dela é zero.
  ...loosen('lids', [0, 0.335, 0], [hide('head', 'focinho', plate([[s * 0.04, 0.335, -0.324], [s * 0.178, 0.335, -0.318], [s * 0.044, 0.212, -0.336], [s * 0.172, 0.212, -0.326]], 0.02))]),
];

export const ear = (s: number): Prop[] => loosen(s < 0 ? 'earLeft' : 'earRight', [s * 0.15, 0.29, -0.03], [
  hide('head', 'pelo', [[s * 0.14, 0.34, -0.05], [s * 0.14, 0.24, -0.05], [s * 0.15, 0.29, 0.01], [s * 0.3, 0.31, -0.07], [s * 0.42, 0.22, -0.07], [s * 0.47, 0.14, -0.05], [s * 0.31, 0.17, -0.06], [s * 0.3, 0.25, 0]]),
  flat('head', 'lilás', plate([[s * 0.2, 0.275, -0.075], [s * 0.2, 0.245, -0.075], [s * 0.3, 0.28, -0.092], [s * 0.31, 0.2, -0.085], [s * 0.41, 0.19, -0.085]], 0.02)),
]);

/** Cabeça sem olho, orelha nem lã. */
export const skull = (): Prop[] => [
  // Pescoço.
  hide('head', 'pelo', [...ring(6, -0.1, 0.15, 0, 0.02), ...ring(6, 0.22, 0.16, 0, 0)]),
  hide('head', 'pelo', [-1, 1].flatMap((s): Vec[] => [[s * 0.15, 0.4, -0.08], [s * 0.18, 0.28, -0.15], [s * 0.155, 0.39, -0.22], [s * 0.16, 0.16, 0], [s * 0.11, 0.02, -0.05], [s * 0.1, 0.05, -0.22], [s * 0.125, 0.22, -0.3]])),
  hide('head', 'focinho', [-1, 1].flatMap((s): Vec[] => [[s * 0.05, 0.25, -0.28], [s * 0.1, 0.165, -0.27], [s * 0.1, 0.02, -0.24], [s * 0.065, 0.155, -0.46], [s * 0.085, 0.06, -0.475], [s * 0.065, -0.035, -0.44], [s * 0.07, -0.03, -0.18]])),
  flat('head', 'preto', plate([[-0.045, 0.0, -0.468], [0.045, 0.0, -0.468], [-0.045, 0.012, -0.472], [0.045, 0.012, -0.472]])),
  flat('head', 'preto', plate([[-0.007, 0.0, -0.472], [0.007, 0.0, -0.472], [-0.007, 0.06, -0.479], [0.007, 0.06, -0.479]])),
  ...both((s) => [
    flat('head', 'preto', plate([[s * 0.018, 0.075, -0.478], [s * 0.05, 0.1, -0.474], [s * 0.05, 0.08, -0.478], [s * 0.022, 0.06, -0.482]])),
  ]),
];

export const skullCap = (): Prop =>
  hide('head', 'pelo', [-1, 1].flatMap((s): Vec[] => [[s * 0.15, 0.4, -0.1], [s * 0.155, 0.34, 0.11], [s * 0.12, 0.1, 0.14], [s * 0.15, 0.16, -0.02], [s * 0.1, 0.44, 0.04], [s * 0.05, 0.43, -0.12]]));

const dressed = (bone: Bone, color: Color | undefined, points: readonly Vec[]) => (color ? flat(bone, color, points) : hide(bone, 'pelo', points));

const HOOF = 0.15;
const LEG = 0.667;

/** color: calça ou metal no lugar do pelo. */
export const leg = (side: 'Left' | 'Right', x: number, color?: Color): Prop[] => {
  const [thigh, shin]: Bone[] = [`leg${side}`, `shin${side}`];
  const ankle = HOOF - LEG + KNEE;
  const sole = KNEE - LEG;
  return [
    dressed(thigh, color, [...ring(5, 0.02, 0.12, x), ...ring(5, -KNEE, 0.102, x), ...ring(5, -KNEE - 0.06, 0.06, x)]),
    dressed(shin, color, [...ring(5, 0.06, 0.06, x), ...ring(5, 0, 0.1, x), ...ring(5, ankle, 0.08, x)]),
    flat(shin, 'grafite', [...square(x, ankle, -0.1, 0.08, 0), ...[-0.14, 0.1].flatMap((z): Vec[] => [[x - 0.1, sole, z], [x + 0.1, sole, z]]), [x - 0.08, ankle, 0.08], [x + 0.08, ankle, 0.08]]),
  ];
};

/** O ombro fica por fora da lã e o casco termina no meio, onde está a arma. */
const SHOULDER_OUT = 0.07;

/** A partir do cotovelo, que é a origem do antebraço. */
const down = (y: number) => y + ELBOW;

export const arm = (bone: 'armLeft' | 'armRight', side: number, color?: Color): Prop[] => {
  const fore = bone === 'armLeft' ? 'foreLeft' : 'foreRight';
  return [
    dressed(bone, color, [...ring(5, 0.05, 0.05, side * SHOULDER_OUT * 0.6), ...ring(5, -0.08, 0.105, side * SHOULDER_OUT), ...ring(5, -ELBOW, 0.085, side * SHOULDER_OUT * 0.2), ...ring(5, -ELBOW - 0.05, 0.05)]),
    dressed(fore, color, [...ring(5, down(-ELBOW + 0.05), 0.05), ...ring(5, 0, 0.086), ...ring(5, down(-0.56), 0.07)]),
    flat(fore, 'grafite', [...ring(5, down(-0.54), 0.085), ...ring(5, down(-0.69), 0.075)]),
    { ...flat(bone, 'branco', [...ring(5, -0.12, 0.118, side * SHOULDER_OUT * 0.92), ...ring(5, -0.23, 0.11, side * SHOULDER_OUT * 0.7)]), team: true },
  ];
};

/** Lenço na cor do time, com a ponta nas costas pra dar pra ver de trás. */
export const bandana = (): Prop[] => [
  flat('torso', 'branco', [...ring(8, 0.5, 0.3, 0, 0.02), ...ring(8, 0.64, 0.2, 0, -0.02)]),
  flat('torso', 'branco', [[-0.21, 0.55, 0.2], [0.21, 0.55, 0.2], [-0.2, 0.47, 0.3], [0.2, 0.47, 0.3], [0, 0.57, 0.25], [0, 0.4, 0.36], [0, 0.17, 0.385], [0, 0.18, 0.36]]),
].map((prop) => ({ ...prop, team: true }));

export const limbs = (color?: Color): Prop[] => [
  ...arm('armLeft', -1, color),
  ...arm('armRight', 1, color),
  ...leg('Left', -0.03, color),
  ...leg('Right', 0.03, color),
];

export const face = (lids?: Lids): Prop[] => [...skull(), ...both((s) => [...ear(s), ...eye(s, lids)])];

export const fleece = (): Prop[] => [tuft('torso', 'lã de baixo', [0, 0.22, 0.03], [0.27, 0.34, 0.25], 8), ...wool('torso', BODY_WOOL, SIDE_WOOL)];

export const purpleSheep = (): Prop[] => [...fleece(), ...bandana(), ...face(), ...wool('head', HEAD_WOOL, HEAD_SIDE_WOOL), ...limbs()];
