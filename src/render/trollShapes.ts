import type { BufferGeometry } from 'three';
import { chamferBox, convex } from '../pieces/geometry';
import { painted } from '../pieces/kit';
import type { Bone } from './bones';
import type { Coat } from './fur';
import type { Color } from './palette';

export type Vec = readonly [x: number, y: number, z: number];

/** Enfeite já na cor certa, preso num osso. A frente é -z e a origem é o encaixe do osso. */
export interface Prop {
  bone: Bone;
  geometry: BufferGeometry;
  /** Sai na cor do time, no lugar do colete. */
  team?: boolean;
  /** Usa uma folha de pelagem de fur.ts no lugar da paleta. */
  fur?: Coat;
}

/** Caixa de quinas cortadas, pelo centro da base. turn gira em volta dela mesma. */
export function slab(bone: Bone, color: Color, size: Vec, at: Vec, cut = 0.03, turn: Vec = [0, 0, 0]): Prop {
  const geometry = chamferBox(...size, cut).rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]);
  return { bone, geometry: painted(geometry.translate(...at), color) };
}

/** O menor sólido que cobre os pontos. */
export function wedge(bone: Bone, color: Color, points: readonly Vec[]): Prop {
  return { bone, geometry: painted(convex(points), color) };
}

/** Os mesmos enfeites dos dois lados. */
export const both = (make: (side: 1 | -1) => Prop[]): Prop[] => [...make(-1), ...make(1)];

/** Olhos chapados, como os pintados nas roupas. z é a frente da cara. */
export function eyes(y: number, z: number, apart: number, size = 0.07): Prop[] {
  return both((side) => [
    slab('head', 'branco', [size * 1.7, size * 2, 0.02], [side * apart, y, z], 0),
    slab('head', 'preto', [size * 0.9, size * 1.2, 0.02], [side * apart * 0.88, y + size * 0.25, z - 0.01], 0),
    slab('head', 'branco', [size * 0.3, size * 0.35, 0.02], [side * apart * 0.88 + size * 0.2, y + size, z - 0.018], 0),
  ]);
}
