import type { BufferGeometry } from 'three';
import type { Bone } from './bones';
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
}

/** Os mesmos pedaços dos dois lados. */
export const both = (make: (side: 1 | -1) => Prop[]): Prop[] => [...make(-1), ...make(1)];
