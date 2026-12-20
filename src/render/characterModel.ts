import { BufferAttribute, BufferGeometry } from 'three';
import type { Team } from '../map/types';
import { CHARACTERS } from '../sim/characters';
import { ARM_WIDTH, BODY, ELBOW } from './body';
import { BONES, type Mounts } from './bones';
import { FLOCK_LOOKS } from './characterLooks';
import { DYED } from './blockMaterial';
import { COAT_NAMES, type Coat } from './fur';
import { mountsOf, type Prop } from './prop';
import { SUN_DIRECTION } from './sun';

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

const isArm = ({ bone }: Prop) => bone.startsWith('arm') || bone.startsWith('fore');

function addProp(builder: Builder, prop: Prop, side: Team): void {
  const { bone, geometry, team, fur, rainbow } = prop;
  const layer = (team ? TEAM_LAYER[side] : fur ? furLayer(fur) : PALETTE_LAYER) + (rainbow ? DYED : 0);
  const { position, normal, uv } = geometry.attributes;
  const slim = isArm(prop) ? ARM_WIDTH : 1;
  for (let i = 0; i < position.count; i++) {
    builder.vertex([position.getX(i) * slim, position.getY(i), position.getZ(i) * slim], [normal.getX(i), normal.getY(i), normal.getZ(i)], uv.getX(i), uv.getY(i), layer, BONES.indexOf(bone));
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

const mounts = new Map<number, Mounts>();

/** Onde encaixam os enfeites que mexem neste bicho. */
export function characterMounts(character: number): Mounts {
  const found = mounts.get(character) ?? mountsOf(propsOf(character));
  mounts.set(character, found);
  return found;
}

/** Só o braço direito, esticado e deitado pra frente com o casco na origem, pra visão em primeira pessoa. */
export function armGeometry(character: number): BufferGeometry {
  const builder = new Builder();
  for (const prop of propsOf(character)) {
    if (prop.bone === 'armRight') addProp(builder, prop, 'blue');
    if (prop.bone === 'foreRight') addProp(builder, { ...prop, geometry: prop.geometry.translate(0, -ELBOW, 0) }, 'blue');
  }
  return builder.build().translate(0, BODY.arm - 0.06, 0).scale(0.42 / ARM_WIDTH, 0.85, 0.42 / ARM_WIDTH).rotateX(Math.PI / 2);
}
