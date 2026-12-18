import { BoxGeometry, type BufferGeometry } from 'three';
import type { Team } from '../map/types';
import { chamferBox, convex, lathe, projectUv } from '../pieces/geometry';
import type { SolidMaterial } from './materials';
import { Mesher } from './mesher';
import { SUN_DIRECTION } from './sun';

export const BONES = ['torso', 'head', 'armLeft', 'armRight', 'thighLeft', 'thighRight', 'shinLeft', 'shinRight'] as const;
export type Bone = (typeof BONES)[number];

/** Medidas do boneco em metros. A frente é -z e os pés ficam em y = 0. */
export const BODY = { hip: 0.88, hipWidth: 0.11, neck: 0.56, shoulder: 0.46, shoulderWidth: 0.255, thigh: 0.42, shin: 0.46 };

/** Textura mais fina que a do mapa: o corpo é pequeno. */
const PIXELS = 4;

type Dress = [material: SolidMaterial, tint: number, ...geometries: BufferGeometry[]];

const block = (w: number, h: number, d: number, x: number, y: number, z: number, cut = 0.04) =>
  chamferBox(w, h, d, cut, x, y, z);
const flat = (w: number, h: number, d: number, x: number, y: number, z: number) =>
  new BoxGeometry(w, h, d).toNonIndexed().translate(x, y, z);

/** Prisma de base e topo diferentes, pra peito, coxa e canela não virarem caixa. */
function taper(bottom: [w: number, d: number], top: [w: number, d: number], height: number, y: number): BufferGeometry {
  const ring = ([w, d]: [number, number], at: number) => {
    const c = Math.min(w, d) * 0.28;
    return [-1, 1].flatMap((sx) =>
      [-1, 1].flatMap((sz): [number, number, number][] => [
        [(sx * w) / 2, at, sz * (d / 2 - c)],
        [sx * (w / 2 - c), at, (sz * d) / 2],
      ]),
    );
  };
  return convex([...ring(bottom, y), ...ring(top, y + height)]);
}

function head(team: Team): Dress[] {
  const face: Dress[] = [
    ['skin', 1, lathe([[0.065, -0.06], [0.07, 0.06]], 7), taper([0.17, 0.19], [0.22, 0.24], 0.1, 0.03), block(0.22, 0.17, 0.24, 0, 0.13, 0)],
    ['skin', 0.9, flat(0.035, 0.05, 0.04, 0, 0.135, -0.13)],
    ['wool_white', 1, flat(0.05, 0.034, 0.01, -0.055, 0.18, -0.121), flat(0.05, 0.034, 0.01, 0.055, 0.18, -0.121)],
    ['glove', 0.5, flat(0.02, 0.034, 0.01, -0.048, 0.18, -0.125), flat(0.02, 0.034, 0.01, 0.048, 0.18, -0.125)],
  ];
  if (team === 'blue') {
    return [
      ...face,
      ['wool_blue', 0.95, lathe([[0.165, 0.2], [0.168, 0.25], [0.14, 0.33], [0.07, 0.37]], 9)],
      ['wool_blue', 0.7, block(0.2, 0.02, 0.09, 0, 0.205, -0.17, 0), block(0.03, 0.12, 0.12, -0.15, 0.1, 0.02, 0), block(0.03, 0.12, 0.12, 0.15, 0.1, 0.02, 0)],
      ['metal', 1, block(0.1, 0.06, 0.03, 0, 0.255, -0.155, 0)],
    ];
  }
  return [
    ...face,
    // Lenço cobrindo a boca, faixa na testa e as pontas do nó atrás.
    ['wool_red', 1, taper([0.16, 0.2], [0.245, 0.275], 0.11, 0.025), block(0.245, 0.06, 0.265, 0, 0.225, 0, 0)],
    ['wool_red', 0.8, flat(0.045, 0.16, 0.02, -0.03, 0.16, 0.15).rotateX(0.12), flat(0.045, 0.12, 0.02, 0.04, 0.18, 0.15).rotateX(0.2)],
    ['dirt', 0.45, taper([0.235, 0.255], [0.16, 0.18], 0.07, 0.285), block(0.23, 0.12, 0.06, 0, 0.11, 0.105, 0)],
  ];
}

function torso(team: Team): Dress[] {
  const cloth = team === 'blue' ? 'wool_blue' : 'wool_red';
  const shirt = team === 'blue' ? 'camo' : 'burlap';
  return [
    [shirt, 1, taper([0.33, 0.21], [0.43, 0.25], 0.4, 0.1), taper([0.43, 0.25], [0.2, 0.16], 0.08, 0.5)],
    [team === 'blue' ? 'camo' : 'dirt', team === 'blue' ? 0.85 : 0.6, taper([0.31, 0.21], [0.33, 0.21], 0.14, -0.06)],
    [cloth, 1, taper([0.36, 0.25], [0.4, 0.29], 0.3, 0.17), flat(0.07, 0.1, 0.26, -0.13, 0.5, 0), flat(0.07, 0.1, 0.26, 0.13, 0.5, 0)],
    ['glove', 1, taper([0.35, 0.23], [0.35, 0.23], 0.05, 0.07)],
    ['metal', 1.1, flat(0.06, 0.04, 0.02, 0, 0.095, -0.12)],
    ...(team === 'blue'
      ? ([
          ['camo', 0.8, block(0.09, 0.11, 0.05, -0.11, 0.2, -0.15, 0), block(0.09, 0.11, 0.05, 0.01, 0.2, -0.15, 0)],
          ['camo', 0.75, block(0.27, 0.32, 0.12, 0, 0.16, 0.19)],
          ['metal', 0.9, flat(0.02, 0.2, 0.02, 0.1, 0.57, 0.2)],
        ] satisfies Dress[])
      : ([
          ['burlap', 0.8, flat(0.06, 0.45, 0.02, 0, 0.32, -0.152).rotateZ(0.65), block(0.16, 0.18, 0.09, 0.2, -0.04, 0.04, 0)],
          ['barrel', 0.9, lathe([[0.09, -0.16], [0.09, 0.16]], 7).rotateZ(Math.PI / 2).translate(0, 0.42, 0.18)],
        ] satisfies Dress[])),
  ];
}

function arm(team: Team, side: number): Dress[] {
  const sleeve = team === 'blue' ? 'camo' : 'burlap';
  const cloth = team === 'blue' ? 'wool_blue' : 'wool_red';
  return [
    [cloth, 0.95, taper([0.13, 0.15], [0.11, 0.13], 0.13, -0.08)],
    [sleeve, 1, taper([0.095, 0.105], [0.12, 0.135], 0.22, -0.28)],
    team === 'blue'
      ? [sleeve, 0.9, taper([0.08, 0.085], [0.1, 0.11], 0.2, -0.47)]
      : ['skin', 1, taper([0.07, 0.075], [0.085, 0.095], 0.2, -0.47)],
    ['glove', 1, block(0.075, 0.12, 0.1, 0, -0.58, 0, 0), flat(0.03, 0.06, 0.035, side * -0.04, -0.5, -0.045)],
  ];
}

function thigh(team: Team, side: number): Dress[] {
  const pants = team === 'blue' ? 'camo' : 'dirt';
  return [
    [pants, team === 'blue' ? 0.9 : 0.62, taper([0.135, 0.15], [0.175, 0.195], 0.46, -0.42)],
    ...(team === 'blue' ? ([['camo', 0.7, block(0.04, 0.14, 0.12, side * 0.09, -0.28, 0, 0)]] satisfies Dress[]) : []),
  ];
}

function shin(team: Team): Dress[] {
  return [
    [team === 'blue' ? 'camo' : 'dirt', team === 'blue' ? 0.85 : 0.6, taper([0.115, 0.125], [0.135, 0.15], 0.3, -0.28)],
    ['glove', 1.1, block(0.11, 0.09, 0.03, 0, -0.06, -0.075, 0)],
    ['glove', team === 'blue' ? 0.8 : 1, taper([0.13, 0.15], [0.135, 0.15], 0.2, -0.46), block(0.13, 0.09, 0.26, 0, -0.46, -0.05, 0.03)],
  ];
}

/** Uma malha só por time. Cada vértice sabe de que osso é. */
export function createAvatarGeometry(team: Team): BufferGeometry {
  const mesher = new Mesher({ sun: SUN_DIRECTION });
  const parts: Record<Bone, Dress[]> = {
    torso: torso(team),
    head: head(team),
    armLeft: arm(team, -1),
    armRight: arm(team, 1),
    thighLeft: thigh(team, -1),
    thighRight: thigh(team, 1),
    shinLeft: shin(team),
    shinRight: shin(team),
  };
  BONES.forEach((name, bone) => {
    for (const [material, tint, ...geometries] of parts[name]) {
      for (const geometry of geometries) {
        geometry.computeVertexNormals();
        mesher.add({ geometry: projectUv(geometry, PIXELS), material }, { tint: tint * 0.95, shadeFrom: null, bone });
      }
    }
  });
  const { geometry } = mesher.build()[0];
  geometry.boundingSphere!.center.set(0, 0.9, 0);
  geometry.boundingSphere!.radius = 1.3;
  return geometry;
}
