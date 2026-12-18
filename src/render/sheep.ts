import type { BufferGeometry } from 'three';
import { convex, seeded } from '../pieces/geometry';
import { painted } from '../pieces/kit';
import type { Bone } from './bones';
import { furUv, type Fur } from './fur';
import type { Color } from './palette';
import { both, type Prop, type Vec } from './trollShapes';

/** Sólido coberto de pelo. */
function furry(bone: Bone, fur: Fur, geometry: BufferGeometry): Prop {
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ...furUv(fur, uv.getX(i), uv.getY(i)));
  return { bone, geometry, fur: true };
}

const hide = (bone: Bone, fur: Fur, points: readonly Vec[]) => furry(bone, fur, convex(points));
const flat = (bone: Bone, color: Color, points: readonly Vec[]): Prop => ({ bone, geometry: painted(convex(points), color) });

/** Anéis de um tufo: [raio, altura], como na copa das árvores. */
const TUFT = [[0.72, -0.72], [1, 0.02], [0.68, 0.78]] as const;

function tuft(bone: Bone, fur: Fur, [x, y, z]: Vec, [rx, ry, rz]: Vec, sides = 6): Prop {
  const random = seeded(x, y, z);
  const points = TUFT.flatMap(([radius, level]) =>
    Array.from({ length: sides }, (_, i): Vec => {
      const angle = (i / sides) * Math.PI * 2 + level * 1.3 + x * 5;
      const reach = radius * (0.92 + random() * 0.16);
      return [x + Math.cos(angle) * reach * rx, y + level * ry, z + Math.sin(angle) * reach * rz];
    }),
  );
  return hide(bone, fur, points);
}

const ring = (sides: number, y: number, radius: number, x = 0, z = 0): Vec[] =>
  Array.from({ length: sides }, (_, i) => {
    const angle = ((i + 0.5) / sides) * Math.PI * 2;
    return [x + Math.cos(angle) * radius, y, z + Math.sin(angle) * radius];
  });

/** Placa fina de frente pra câmera, com os cantos na ordem que vierem. */
const plate = (corners: readonly Vec[], depth = 0.03): Vec[] => corners.flatMap(([x, y, z]): Vec[] => [[x, y, z], [x, y, z + depth]]);
const square = (x: number, y: number, z: number, half: number, tall: number): Vec[] =>
  plate([[x - half, y - tall, z], [x + half, y - tall, z], [x - half, y + tall, z], [x + half, y + tall, z]]);

/** Em metros, a partir do quadril. */
const BODY_WOOL: readonly [x: number, y: number, z: number, size: number][] = [
  [0, 0.04, -0.12, 0.2],
  [0, 0.3, -0.13, 0.22],
  [0, 0.22, 0.17, 0.2],
];
const SIDE_WOOL: typeof BODY_WOOL = [
  [0.15, 0.08, -0.08, 0.19],
  [0.17, 0.33, -0.04, 0.19],
  [0.14, 0.09, 0.13, 0.19],
  [0.15, 0.36, 0.13, 0.18],
];
const HEAD_WOOL: typeof BODY_WOOL = [
  [0, 0.5, -0.04, 0.15],
  [0, 0.45, 0.12, 0.17],
  [0, 0.24, 0.15, 0.18],
];
const HEAD_SIDE_WOOL: typeof BODY_WOOL = [
  [0.13, 0.43, -0.06, 0.145],
  [0.15, 0.36, 0.1, 0.16],
];

const wool = (bone: Bone, centers: typeof BODY_WOOL, pairs: typeof BODY_WOOL): Prop[] => {
  const one = ([x, y, z, size]: (typeof BODY_WOOL)[number], side: number) => tuft(bone, 'lã', [x * side, y, z], [size, size * 0.9, size]);
  return [...centers.map((each) => one(each, 1)), ...both((side) => pairs.map((each) => one(each, side)))];
};

const face = (): Prop[] => [
  // Pescoço.
  hide('head', 'pelo', [...ring(6, -0.1, 0.15, 0, 0.02), ...ring(6, 0.22, 0.16, 0, 0)]),
  hide('head', 'pelo', [-1, 1].flatMap((s): Vec[] => [[s * 0.15, 0.4, -0.08], [s * 0.18, 0.28, -0.15], [s * 0.155, 0.39, -0.22], [s * 0.16, 0.16, 0], [s * 0.11, 0.02, -0.05], [s * 0.1, 0.05, -0.22], [s * 0.125, 0.22, -0.3]])),
  hide('head', 'focinho', [-1, 1].flatMap((s): Vec[] => [[s * 0.05, 0.25, -0.28], [s * 0.1, 0.165, -0.27], [s * 0.1, 0.02, -0.24], [s * 0.065, 0.155, -0.46], [s * 0.085, 0.06, -0.475], [s * 0.065, -0.035, -0.44], [s * 0.07, -0.03, -0.18]])),
  flat('head', 'preto', plate([[-0.045, 0.0, -0.468], [0.045, 0.0, -0.468], [-0.045, 0.012, -0.472], [0.045, 0.012, -0.472]])),
  flat('head', 'preto', plate([[-0.007, 0.0, -0.472], [0.007, 0.0, -0.472], [-0.007, 0.06, -0.479], [0.007, 0.06, -0.479]])),
  ...both((s) => [
    hide('head', 'pelo', [[s * 0.14, 0.34, -0.05], [s * 0.14, 0.24, -0.05], [s * 0.15, 0.29, 0.01], [s * 0.3, 0.31, -0.07], [s * 0.42, 0.22, -0.07], [s * 0.47, 0.14, -0.05], [s * 0.31, 0.17, -0.06], [s * 0.3, 0.25, 0]]),
    flat('head', 'lilás', plate([[s * 0.2, 0.275, -0.075], [s * 0.2, 0.245, -0.075], [s * 0.3, 0.28, -0.092], [s * 0.31, 0.2, -0.085], [s * 0.41, 0.19, -0.085]], 0.02)),
    flat('head', 'branco', square(s * 0.11, 0.272, -0.302, 0.058, 0.05)),
    flat('head', 'preto', square(s * 0.1, 0.262, -0.312, 0.025, 0.04)),
    // Pálpebra pesada.
    hide('head', 'focinho', plate([[s * 0.04, 0.293, -0.322], [s * 0.178, 0.293, -0.316], [s * 0.04, 0.345, -0.312], [s * 0.178, 0.34, -0.306]], 0.08)),
    flat('head', 'preto', plate([[s * 0.018, 0.075, -0.478], [s * 0.05, 0.1, -0.474], [s * 0.05, 0.08, -0.478], [s * 0.022, 0.06, -0.482]])),
  ]),
];

const HOOF = 0.15;
const LEG = 0.667;

const leg = (bone: Bone, x: number): Prop[] => [
  hide(bone, 'pelo', [...ring(5, 0.02, 0.12, x), ...ring(5, HOOF - LEG, 0.08, x)]),
  flat(bone, 'grafite', [...square(x, HOOF - LEG, -0.1, 0.08, 0).map(([px, y, z]): Vec => [px, y, z]), ...[-0.14, 0.1].flatMap((z): Vec[] => [[x - 0.1, -LEG, z], [x + 0.1, -LEG, z]]), [x - 0.08, HOOF - LEG, 0.08], [x + 0.08, HOOF - LEG, 0.08]]),
];

/** O ombro fica por fora da lã e o casco termina no meio, onde está a arma. */
const SHOULDER_OUT = 0.07;

const arm = (bone: Bone, side: number): Prop[] => [
  hide(bone, 'pelo', [...ring(5, 0.05, 0.05, side * SHOULDER_OUT * 0.6), ...ring(5, -0.08, 0.105, side * SHOULDER_OUT), ...ring(5, -0.56, 0.07)]),
  flat(bone, 'grafite', [...ring(5, -0.54, 0.085), ...ring(5, -0.69, 0.075)]),
  { ...flat(bone, 'branco', [...ring(5, -0.12, 0.118, side * SHOULDER_OUT * 0.92), ...ring(5, -0.23, 0.11, side * SHOULDER_OUT * 0.7)]), team: true },
];

/** Lenço na cor do time, com a ponta nas costas pra dar pra ver de trás. */
const bandana = (): Prop[] => [
  flat('torso', 'branco', [...ring(8, 0.5, 0.3, 0, 0.02), ...ring(8, 0.64, 0.2, 0, -0.02)]),
  flat('torso', 'branco', [[-0.21, 0.55, 0.2], [0.21, 0.55, 0.2], [-0.2, 0.47, 0.3], [0.2, 0.47, 0.3], [0, 0.57, 0.25], [0, 0.4, 0.36], [0, 0.17, 0.385], [0, 0.18, 0.36]]),
].map((prop) => ({ ...prop, team: true }));

export const purpleSheep = (): Prop[] => [
  tuft('torso', 'lã de baixo', [0, 0.22, 0.03], [0.27, 0.34, 0.25], 8),
  ...wool('torso', BODY_WOOL, SIDE_WOOL),
  ...bandana(),
  ...face(),
  ...wool('head', HEAD_WOOL, HEAD_SIDE_WOOL),
  ...arm('armLeft', -1),
  ...arm('armRight', 1),
  ...leg('legLeft', -0.03),
  ...leg('legRight', 0.03),
];
