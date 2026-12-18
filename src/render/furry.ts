import { BufferAttribute, BufferGeometry, Vector3 } from 'three';
import { convex, seeded } from '../pieces/geometry';
import { painted } from '../pieces/kit';
import type { Bone } from './bones';
import { furUv, type Coat, type Fur } from './fur';
import type { Color } from './palette';
import type { Prop, Vec } from './trollShapes';

/** Sólido coberto de pelo. */
function furry(bone: Bone, fur: Fur, geometry: BufferGeometry): Prop {
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, ...furUv(fur, uv.getX(i), uv.getY(i)));
  return { bone, geometry, fur: 'roxa' };
}

export const hide = (bone: Bone, fur: Fur, points: readonly Vec[]) => furry(bone, fur, convex(points));
export const flat = (bone: Bone, color: Color, points: readonly Vec[]): Prop => ({ bone, geometry: painted(convex(points), color) });

/** Anéis de um tufo: [raio, altura], como na copa das árvores. */
const TUFT = [[0.72, -0.72], [1, 0.02], [0.68, 0.78]] as const;

export function tuft(bone: Bone, fur: Fur, [x, y, z]: Vec, [rx, ry, rz]: Vec, sides = 6): Prop {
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

export const ring = (sides: number, y: number, radius: number, x = 0, z = 0): Vec[] =>
  Array.from({ length: sides }, (_, i) => {
    const angle = ((i + 0.5) / sides) * Math.PI * 2;
    return [x + Math.cos(angle) * radius, y, z + Math.sin(angle) * radius];
  });

/** Placa fina de frente pra câmera, com os cantos na ordem que vierem. */
export const plate = (corners: readonly Vec[], depth = 0.03): Vec[] => corners.flatMap(([x, y, z]): Vec[] => [[x, y, z], [x, y, z + depth]]);
export const square = (x: number, y: number, z: number, half: number, tall: number): Vec[] =>
  plate([[x - half, y - tall, z], [x + half, y - tall, z], [x - half, y + tall, z], [x + half, y + tall, z]]);

/** Troca a pelagem de tudo que tem pelo. */
export const dye = (props: readonly Prop[], coat: Coat): Prop[] => props.map((prop) => (prop.fur ? { ...prop, fur: coat } : prop));

/** Um ponto do caminho do chifre: onde passa e a grossura ali. */
export type Knot = readonly [x: number, y: number, z: number, radius: number];

/** Chifre: tubo que afina seguindo um caminho. Só o lado de fora, sem tampa entre os gomos. */
export function horn(bone: Bone, color: Color, path: readonly Knot[], sides = 5): Prop {
  const centers = path.map(([x, y, z]) => new Vector3(x, y, z));
  const rings = path.map(([, , , radius], i) => {
    const way = centers[Math.min(i + 1, centers.length - 1)].clone().sub(centers[Math.max(i - 1, 0)]).normalize();
    const side = new Vector3(0, way.z, -way.y).normalize();
    const across = way.clone().cross(side);
    return Array.from({ length: sides }, (_, k) => {
      const angle = (k / sides) * Math.PI * 2;
      return centers[i].clone().addScaledVector(side, Math.cos(angle) * radius).addScaledVector(across, Math.sin(angle) * radius);
    });
  });
  const corners: Vector3[] = [];
  for (let i = 0; i + 1 < rings.length; i++) {
    for (let k = 0; k < sides; k++) {
      const [a, b, c, d] = [rings[i][k], rings[i][(k + 1) % sides], rings[i + 1][(k + 1) % sides], rings[i + 1][k]];
      corners.push(a, b, c);
      if (i + 2 < rings.length) corners.push(a, c, d);
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(corners.flatMap((corner) => corner.toArray())), 3));
  geometry.computeVertexNormals();
  return { bone, geometry: painted(geometry, color) };
}
