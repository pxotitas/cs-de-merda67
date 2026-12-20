import type { BufferGeometry } from 'three';
import { FLAIR_BONES, type Bone, type FlairBone, type Mount, type Mounts } from './bones';
import type { Coat } from './fur';

export type Vec = readonly [x: number, y: number, z: number];

/** Pedaço de um bicho, já na cor certa, preso num osso. A frente é -z e a origem é o encaixe do osso. */
export interface Prop {
  bone: Bone;
  geometry: BufferGeometry;
  /** Sai na cor do time. */
  team?: boolean;
  /** Usa uma folha de pelagem de fur.ts no lugar da paleta. */
  fur?: Coat;
  /** Lã que muda de cor sozinha. */
  rainbow?: boolean;
  /** Onde o enfeite encaixa, se o osso é um deles. */
  mount?: Mount;
}

/** Solta estes pedaços do corpo e prende num enfeite que mexe, girando em volta de at. */
export function loosen(bone: FlairBone, at: Vec, props: readonly Prop[]): Prop[] {
  return props.map((prop) => ({ ...prop, bone, mount: { parent: prop.bone === 'torso' ? 'torso' : 'head', at }, geometry: prop.geometry.translate(-at[0], -at[1], -at[2]) }));
}

export function mountsOf(props: readonly Prop[]): Mounts {
  const mounts: Mounts = {};
  for (const { bone, mount } of props) if (mount) mounts[FLAIR_BONES.find((name) => name === bone)!] = mount;
  return mounts;
}

/** Os mesmos pedaços dos dois lados. */
export const both = (make: (side: 1 | -1) => Prop[]): Prop[] => [...make(-1), ...make(1)];
