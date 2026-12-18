import { BufferAttribute, BufferGeometry } from 'three';
import { uvOfColor, uvOfKit, type Color } from '../render/palette';
import type { Collider } from '../sim/types';
import kit from './kit.json';

/** Modelos prontos do Kenney, convertidos por scripts/build_kit.py. Frente pro norte, base em y = 0. */
export type KitModel = keyof typeof kit.models;

interface Decoded {
  scale: number;
  points: Int16Array;
  corners: Uint16Array;
  faces: Uint8Array;
}

type Meshes = Record<KitModel, { scale: number; points: string; corners: string; faces: string }>;

let meshes: Meshes | null = null;
const decoded = new Map<KitModel, Decoded>();

/** Baixa as malhas. Precisa terminar antes de desenhar qualquer modelo; a colisão não depende disso. */
export async function loadKit(): Promise<void> {
  meshes ??= (await import('./kitMesh.json')).default;
}

function bytes(text: string): ArrayBuffer {
  return Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer;
}

function decode(name: KitModel): Decoded {
  let model = decoded.get(name);
  if (!model) {
    if (!meshes) throw new Error('modelo pedido antes de loadKit');
    const { scale, points, corners, faces } = meshes[name];
    model = { scale, points: new Int16Array(bytes(points)), corners: new Uint16Array(bytes(corners)), faces: new Uint8Array(bytes(faces)) };
    decoded.set(name, model);
  }
  return model;
}

/** Malha nova a cada chamada, porque quem usa move e gira. paint é a cor da lataria dos carros. */
export function kitGeometry(name: KitModel, paint: Color = 'tinta branca'): BufferGeometry {
  const { colors } = kit.models[name];
  const { scale, points, corners, faces } = decode(name);
  const position = new Float32Array(corners.length * 3);
  const uv = new Float32Array(corners.length * 2);
  corners.forEach((corner, i) => {
    for (let axis = 0; axis < 3; axis++) position[i * 3 + axis] = points[corner * 3 + axis] * scale;
    const color = colors[faces[Math.floor(i / 3)]];
    uv.set(color < 0 ? uvOfColor(paint) : uvOfKit(color), i * 2);
  });
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
  geometry.computeVertexNormals();
  return geometry;
}

export function kitColliders(name: KitModel): Collider[] {
  return kit.models[name].boxes.map(([minX, maxX, minZ, maxZ, minY, maxY]) => ({ minX, maxX, minY, maxY, minZ, maxZ }));
}

/** Pinta a malha inteira de uma cor da paleta. */
export function painted(geometry: BufferGeometry, color: Color): BufferGeometry {
  const [u, v] = uvOfColor(color);
  const uv = new Float32Array(geometry.getAttribute('position').count * 2);
  for (let i = 0; i < uv.length; i += 2) uv.set([u, v], i);
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
  return geometry;
}
