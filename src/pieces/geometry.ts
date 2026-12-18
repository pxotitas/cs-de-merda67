import { BoxGeometry, BufferAttribute, Float32BufferAttribute, PlaneGeometry, Vector3, type BufferGeometry } from 'three';
import { ConvexGeometry } from 'three/addons/geometries/ConvexGeometry.js';
import type { Collider } from '../sim/types';

type Point = readonly [number, number, number];

/** Prisma de 8 lados feito de três caixas. radius é a distância até o meio de um lado. */
export function octagon(radius: number, h: number, y = 0): Collider[] {
  const side = radius * 0.83;
  const middle = radius * 0.97;
  return [
    box(radius * 2, h, side, 0, y),
    box(side, h, radius * 2, 0, y),
    box(middle * 1.42, h, middle * 1.42, 0, y),
  ];
}

export function box(
  w: number,
  h: number,
  d: number,
  x = 0,
  y = 0,
  z = 0,
): Collider {
  return {
    minX: x - w / 2,
    maxX: x + w / 2,
    minY: y,
    maxY: y + h,
    minZ: z - d / 2,
    maxZ: z + d / 2,
  };
}

/** Projeta a textura pelo lado de cada face: 1 metro = 16 pixels, estilo bloco. */
export function projectUv(geometry: BufferGeometry, scale = 1): BufferGeometry {
  geometry.computeBoundingBox();
  const min = geometry.boundingBox!.min;
  const pos = geometry.getAttribute('position');
  const normal = geometry.getAttribute('normal');
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = (pos.getX(i) - min.x) * scale;
    const y = (pos.getY(i) - min.y) * scale;
    const z = (pos.getZ(i) - min.z) * scale;
    const ax = Math.abs(normal.getX(i));
    const ay = Math.abs(normal.getY(i));
    const az = Math.abs(normal.getZ(i));
    const [u, v] = ay >= ax && ay >= az ? [x, z] : ax >= az ? [z, y] : [x, y];
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
  return geometry;
}

export function convex(points: readonly Point[], uvScale = 1): BufferGeometry {
  return projectUv(new ConvexGeometry(points.map((p) => new Vector3(...p))), uvScale);
}

/** Abaixo disso o corte não aparece, e uma caixa lisa usa quase 4 vezes menos triângulos. */
const VISIBLE_CUT = 0.04;
export const DEFAULT_CUT = 0.05;

/** Caixa com as quinas cortadas. A base fica em y. */
export function chamferBox(
  w: number,
  h: number,
  d: number,
  cut = DEFAULT_CUT,
  x = 0,
  y = 0,
  z = 0,
): BufferGeometry {
  const c = Math.min(cut, w / 3, h / 3, d / 3);
  if (c < VISIBLE_CUT) return projectUv(new BoxGeometry(w, h, d).toNonIndexed()).translate(x, y + h / 2, z);
  const points: Point[] = [];
  for (const sx of [-1, 1]) {
    for (const sy of [-1, 1]) {
      for (const sz of [-1, 1]) {
        const px = (sx * w) / 2;
        const py = (sy * h) / 2;
        const pz = (sz * d) / 2;
        points.push([px, py - sy * c, pz - sz * c]);
        points.push([px - sx * c, py, pz - sz * c]);
        points.push([px - sx * c, py - sy * c, pz]);
      }
    }
  }
  return convex(points).translate(x, y + h / 2, z);
}

/** Sólido de revolução com poucos lados. profile = [raio, altura][] de baixo pra cima. */
export function lathe(
  profile: readonly (readonly [radius: number, y: number])[],
  sides = 8,
  uvScale = 1,
): BufferGeometry {
  const points: Point[] = [];
  for (const [radius, y] of profile) {
    for (let i = 0; i < sides; i++) {
      const angle = ((i + 0.5) / sides) * Math.PI * 2;
      points.push([Math.cos(angle) * radius, y, Math.sin(angle) * radius]);
    }
  }
  return convex(points, uvScale);
}

/** Dois planos cruzados, pra flores e mato. */
export function crossedPlanes(size: number, x: number, z: number, angle: number): BufferGeometry[] {
  return [0, Math.PI / 2].map((extra) => {
    const plane = new PlaneGeometry(size, size).toNonIndexed();
    plane.translate(0, size / 2, 0).rotateY(angle + extra).translate(x, 0, z);
    const up = new Float32Array(plane.getAttribute('position').count * 3);
    for (let i = 1; i < up.length; i += 3) up[i] = 1;
    plane.setAttribute('normal', new Float32BufferAttribute(up, 3));
    return plane;
  });
}

/** Aleatório com semente, pra todo mundo ver exatamente o mesmo mapa. */
export function seeded(...seed: number[]): () => number {
  let state = seed.reduce((acc, n) => Math.imul(acc ^ Math.round(n * 1000), 0x01000193), 0x811c9dc5);
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
