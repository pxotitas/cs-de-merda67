import { BufferAttribute, BufferGeometry } from 'three';
import type { Team } from '../map/types';
import { CHARACTERS } from '../sim/characters';
import { BONES } from './bones';
import { FLOCK_LOOKS } from './characterLooks';
import { COAT_NAMES, type Coat } from './fur';
import type { Prop } from './prop';
import { SUN_DIRECTION } from './sun';

/** Dois terços de metro por parte, num corpo de 1,8 m. */
const UNIT = 2 / 3;
/** Medidas em metros. A frente é -z e os pés ficam em y = 0. */
export const BODY = {
  hip: UNIT,
  hipWidth: 0.2 * UNIT,
  shoulder: 0.8 * UNIT,
  shoulderWidth: 0.4 * UNIT,
  neck: 0.9 * UNIT,
  arm: UNIT,
};
/** Camadas da textura dos bonecos, na ordem de loadSkins em assets.ts. */
const TEAM_LAYER: Record<Team, number> = { blue: 0, red: 1 };
const PALETTE_LAYER = 2;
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

function addProp(builder: Builder, { bone, geometry, team, fur }: Prop, side: Team): void {
  const layer = team ? TEAM_LAYER[side] : fur ? furLayer(fur) : PALETTE_LAYER;
  const { position, normal, uv } = geometry.attributes;
  for (let i = 0; i < position.count; i++) {
    builder.vertex([position.getX(i), position.getY(i), position.getZ(i)], [normal.getX(i), normal.getY(i), normal.getZ(i)], uv.getX(i), uv.getY(i), layer, BONES.indexOf(bone));
  }
}

const propsOf = (character: number) => FLOCK_LOOKS[CHARACTERS[character]]();
const cache = new Map<string, BufferGeometry>();

export function characterGeometry(character: number, team: Team): BufferGeometry {
  const key = `${character}:${team}`;
  let geometry = cache.get(key);
  if (geometry) return geometry;
  const builder = new Builder();
  for (const prop of propsOf(character)) addProp(builder, prop, team);
  geometry = builder.build();
  geometry.boundingSphere!.center.set(0, 0.9, 0);
  geometry.boundingSphere!.radius = 1.4;
  cache.set(key, geometry);
  return geometry;
}

/** Só o braço direito, deitado pra frente com o casco na origem, pra visão em primeira pessoa. */
export function armGeometry(character: number): BufferGeometry {
  const builder = new Builder();
  for (const prop of propsOf(character)) if (prop.bone === 'armRight') addProp(builder, prop, 'blue');
  return builder.build().translate(0, BODY.arm - 0.06, 0).scale(0.42, 0.85, 0.42).rotateX(Math.PI / 2);
}
