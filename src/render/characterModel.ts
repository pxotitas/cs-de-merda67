import { BoxGeometry, BufferAttribute, BufferGeometry, Vector3 } from 'three';
import type { Team } from '../map/types';
import { PEOPLE } from '../sim/characters';
import mesh from './characterMesh.json';
import { SUN_DIRECTION } from './sun';
import { PALETTE, PALETTE_COLUMNS, trollOf, type Prop } from './trolls';

export const BONES = ['torso', 'head', 'armLeft', 'armRight', 'legLeft', 'legRight'] as const;
export type Bone = (typeof BONES)[number];

const SOURCE: Record<Bone, keyof typeof mesh> = {
  torso: 'torso',
  head: 'head',
  armLeft: 'arm-left',
  armRight: 'arm-right',
  legLeft: 'leg-left',
  legRight: 'leg-right',
};
/** O original mede 2,7 de altura. */
const SCALE = 1.8 / 2.7;
/** Medidas em metros. A frente é -z e os pés ficam em y = 0. */
export const BODY = {
  hip: SCALE,
  hipWidth: 0.2 * SCALE,
  shoulder: 0.8 * SCALE,
  shoulderWidth: 0.4 * SCALE,
  neck: 0.9 * SCALE,
  arm: SCALE,
};
/** Distância do encaixe original do tronco até o quadril. */
const TORSO_BASE = 0.3;
const VEST_LAYER: Record<Team, number> = { blue: PEOPLE.length, red: PEOPLE.length + 1 };
const PALETTE_LAYER = PEOPLE.length + 2;

class Builder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly lights: number[] = [];
  private readonly layers: number[] = [];
  private readonly bones: number[] = [];

  vertex(position: readonly number[], normal: readonly number[], u: number, v: number, layer: number, bone: number): void {
    const [nx, ny, nz] = normal;
    const sun = Math.max(0, nx * SUN_DIRECTION.x + ny * SUN_DIRECTION.y + nz * SUN_DIRECTION.z);
    this.positions.push(...position);
    this.normals.push(nx * 127, ny * 127, nz * 127);
    this.uvs.push(u, v);
    this.lights.push(245, (ny * 0.5 + 0.5) * 255, sun * 255);
    this.layers.push(layer);
    this.bones.push(bone);
  }

  build(): BufferGeometry {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(new Float32Array(this.positions), 3));
    geometry.setAttribute('normal', new BufferAttribute(new Int8Array(this.normals), 3, true));
    geometry.setAttribute('uv', new BufferAttribute(new Float32Array(this.uvs), 2));
    geometry.setAttribute('light', new BufferAttribute(new Uint8Array(this.lights), 3, true));
    geometry.setAttribute('layer', new BufferAttribute(new Uint8Array(this.layers), 1));
    geometry.setAttribute('bone', new BufferAttribute(new Uint8Array(this.bones), 1));
    geometry.computeBoundingSphere();
    return geometry;
  }
}

/** O original olha pra +z; aqui a frente é -z, então gira meia volta. */
function addPart(builder: Builder, name: Bone, layer: number, stretch: readonly [number, number, number] = [1, 1, 1]): void {
  const { position, uv } = mesh[SOURCE[name]];
  const base = name === 'torso' ? TORSO_BASE : 0;
  const corner = (i: number) =>
    new Vector3(-position[i * 3], position[i * 3 + 1] - base, -position[i * 3 + 2]).multiplyScalar(SCALE).multiply(new Vector3(...stretch));
  for (let i = 0; i < uv.length / 2; i += 3) {
    const [a, b, c] = [corner(i), corner(i + 1), corner(i + 2)];
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize().toArray();
    // No arquivo, v vai de 1 a 2 de cima pra baixo.
    [a, b, c].forEach((point, k) => {
      builder.vertex(point.toArray(), normal, uv[(i + k) * 2], 2 - uv[(i + k) * 2 + 1], layer, BONES.indexOf(name));
    });
  }
}

/** Caixa de cor chapada da fantasia. */
function addProp(builder: Builder, [bone, size, at, color]: Prop): void {
  const index = Object.keys(PALETTE).indexOf(color);
  const u = ((index % PALETTE_COLUMNS) + 0.5) / PALETTE_COLUMNS;
  const v = 1 - (Math.floor(index / PALETTE_COLUMNS) + 0.5) / PALETTE_COLUMNS;
  const box = new BoxGeometry(...size).toNonIndexed().translate(at[0], at[1] + size[1] / 2, at[2]);
  const position = box.getAttribute('position');
  const normal = box.getAttribute('normal');
  for (let i = 0; i < position.count; i++) {
    builder.vertex([position.getX(i), position.getY(i), position.getZ(i)], [normal.getX(i), normal.getY(i), normal.getZ(i)], u, v, PALETTE_LAYER, BONES.indexOf(bone));
  }
}

type Rect = readonly [x: number, y: number, width: number, height: number];

/** Placa do colete, na frente (-z) ou atrás. art é o pedaço da textura que ela mostra. */
function addPlate(builder: Builder, team: Team, side: 1 | -1, [x, y, width, height]: Rect, art: Rect, depth: number): void {
  const z = side * depth;
  const corner = (right: number, up: number) => {
    const [u, v, w, h] = art;
    builder.vertex(
      [x + (right - 0.5) * width, y + up * height, z],
      [0, 0, side],
      u + (side > 0 ? right : 1 - right) * w,
      v + up * h,
      VEST_LAYER[team],
      BONES.indexOf('torso'),
    );
  };
  const order = side > 0 ? [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] : [[0, 0], [1, 1], [1, 0], [0, 0], [0, 1], [1, 1]];
  for (const [right, up] of order) corner(right, up);
}

const PLAIN: Rect = [0.02, 0.3, 0.08, 0.08];

/** Colete de pelada na cor do time, deixando ver a roupa por baixo. */
function addVest(builder: Builder, team: Team, depth: number): void {
  addPlate(builder, team, 1, [0, 0.05, 0.47, 0.5], [0, 0, 1, 1], depth);
  addPlate(builder, team, -1, [0, 0.05, 0.47, 0.22], PLAIN, depth);
  for (const x of [-0.175, 0.175]) addPlate(builder, team, -1, [x, 0.27, 0.12, 0.29], PLAIN, depth);
}

const VEST_DEPTH = 0.215;

/** O colete fica por cima da fantasia, senão não dá pra saber o time. */
function coverOf(character: number): number {
  const troll = trollOf(character);
  const widest = Math.max(0, ...(troll?.props ?? []).filter(([bone]) => bone === 'torso').map(([, size, at]) => size[2] / 2 + Math.abs(at[2])));
  return Math.max(VEST_DEPTH * (troll?.scale?.torso?.[2] ?? 1), widest + 0.012);
}

const cache = new Map<string, BufferGeometry>();

export function characterGeometry(character: number, team: Team): BufferGeometry {
  const key = `${character}:${team}`;
  let geometry = cache.get(key);
  if (geometry) return geometry;
  const builder = new Builder();
  const troll = trollOf(character);
  for (const name of BONES) {
    if (!troll?.hide?.includes(name)) addPart(builder, name, troll?.skin ?? character, troll?.scale?.[name]);
  }
  for (const prop of troll?.props ?? []) addProp(builder, prop);
  addVest(builder, team, coverOf(character));
  geometry = builder.build();
  geometry.boundingSphere!.center.set(0, 0.9, 0);
  geometry.boundingSphere!.radius = 1.4;
  cache.set(key, geometry);
  return geometry;
}

/** Só o braço direito, deitado pra frente com a mão na origem, pra visão em primeira pessoa. */
export function armGeometry(character: number): BufferGeometry {
  const builder = new Builder();
  addPart(builder, 'armRight', trollOf(character)?.skin ?? character);
  const geometry = builder.build();
  geometry.translate(-0.13, BODY.arm - 0.06, 0).scale(0.42, 0.85, 0.42).rotateX(Math.PI / 2);
  return geometry;
}
