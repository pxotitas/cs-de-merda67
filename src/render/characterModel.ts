import { BufferAttribute, BufferGeometry, Vector3 } from 'three';
import type { Team } from '../map/types';
import { CHARACTERS } from '../sim/characters';
import { BONES, type Bone } from './bones';
import mesh from './characterMesh.json';
import { COAT_NAMES, type Coat } from './fur';
import { SUN_DIRECTION } from './sun';
import { trollOf, type Troll } from './trolls';
import type { Prop } from './trollShapes';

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
const VEST_LAYER: Record<Team, number> = { blue: CHARACTERS.length, red: CHARACTERS.length + 1 };
const PALETTE_LAYER = CHARACTERS.length + 2;
const furLayer = (coat: Coat) => PALETTE_LAYER + 1 + COAT_NAMES.indexOf(coat);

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

type Rect = readonly [x: number, y: number, width: number, height: number];

/** Pedaço liso da textura do colete. */
const PLAIN: Rect = [0.02, 0.3, 0.08, 0.08];

/** Forma de cor chapada da fantasia. */
function addProp(builder: Builder, { bone, geometry, team, fur }: Prop, side: Team): void {
  const layer = team ? VEST_LAYER[side] : fur ? furLayer(fur) : PALETTE_LAYER;
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    builder.vertex([position.getX(i), position.getY(i), position.getZ(i)], [normal.getX(i), normal.getY(i), normal.getZ(i)], team ? PLAIN[0] : uv.getX(i), team ? PLAIN[1] : uv.getY(i), layer, BONES.indexOf(bone));
  }
}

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

/** Colete de pelada na cor do time, deixando ver a roupa por baixo. */
function addVest(builder: Builder, team: Team, depth: number): void {
  addPlate(builder, team, 1, [0, 0.05, 0.47, 0.5], [0, 0, 1, 1], depth);
  addPlate(builder, team, -1, [0, 0.05, 0.47, 0.22], PLAIN, depth);
  for (const x of [-0.175, 0.175]) addPlate(builder, team, -1, [x, 0.27, 0.12, 0.29], PLAIN, depth);
}

const VEST_DEPTH = 0.215;
const VEST_HALF = 0.235;
const VEST_GAP = 0.012;

/** O colete fica por cima da fantasia, senão não dá pra saber o time. */
function coverOf(troll: Troll | undefined, props: readonly Prop[]): number {
  let widest = troll?.hide?.includes('torso') ? 0 : VEST_DEPTH * (troll?.scale?.torso?.[2] ?? 1);
  for (const { bone, geometry } of props) {
    if (bone !== 'torso') continue;
    const { position } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
      if (Math.abs(position.getX(i)) < VEST_HALF) widest = Math.max(widest, Math.abs(position.getZ(i)) + VEST_GAP);
    }
  }
  return widest;
}

const cache = new Map<string, BufferGeometry>();

export function characterGeometry(character: number, team: Team): BufferGeometry {
  const key = `${character}:${team}`;
  let geometry = cache.get(key);
  if (geometry) return geometry;
  const builder = new Builder();
  const troll = trollOf(character);
  for (const name of BONES) {
    if (!troll?.hide?.includes(name)) addPart(builder, name, character, troll?.scale?.[name]);
  }
  const props = troll?.props?.() ?? [];
  for (const prop of props) addProp(builder, prop, team);
  if (!props.some((prop) => prop.team)) addVest(builder, team, coverOf(troll, props));
  geometry = builder.build();
  geometry.boundingSphere!.center.set(0, 0.9, 0);
  geometry.boundingSphere!.radius = 1.4;
  cache.set(key, geometry);
  return geometry;
}

/** O braço do Kenney sai do encaixe pro lado. */
const ARM_MIDDLE = 0.13;

/** Só o braço direito, deitado pra frente com a mão na origem, pra visão em primeira pessoa. */
export function armGeometry(character: number): BufferGeometry {
  const builder = new Builder();
  const troll = trollOf(character);
  const own = troll?.hide?.includes('armRight');
  if (own) for (const prop of troll!.props!().filter(({ bone }) => bone === 'armRight')) addProp(builder, prop, 'blue');
  else addPart(builder, 'armRight', character);
  const geometry = builder.build();
  geometry.translate(own ? 0 : -ARM_MIDDLE, BODY.arm - 0.06, 0).scale(0.42, 0.85, 0.42).rotateX(Math.PI / 2);
  return geometry;
}
