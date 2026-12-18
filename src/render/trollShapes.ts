import { IcosahedronGeometry, type BufferGeometry } from 'three';
import { chamferBox, convex, lathe } from '../pieces/geometry';
import { kitGeometry, painted, type KitModel } from '../pieces/kit';
import type { Bone } from './bones';
import type { Color } from './palette';

export type Vec = readonly [x: number, y: number, z: number];

/** Forma já na cor certa, presa num osso. A frente é -z e a origem é o encaixe do osso. */
export interface Prop {
  bone: Bone;
  geometry: BufferGeometry;
  /** Sai na cor do time, no lugar do colete. */
  team?: boolean;
}

/** Bola facetada, com um raio por eixo, pelo centro. */
export function ball(bone: Bone, color: Color, radius: number | Vec, at: Vec, detail = 1): Prop {
  const size = typeof radius === 'number' ? ([radius, radius, radius] as const) : radius;
  return { bone, geometry: painted(new IcosahedronGeometry(1, detail).scale(...size).translate(...at), color) };
}

/** Caixa de quinas cortadas, pelo centro da base. turn gira em volta dela mesma. */
export function slab(bone: Bone, color: Color, size: Vec, at: Vec, cut = 0.03, turn: Vec = [0, 0, 0]): Prop {
  const geometry = chamferBox(...size, cut).rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]);
  return { bone, geometry: painted(geometry.translate(...at), color) };
}

/** Tubo torneado em pé, com os raios de baixo pra cima. */
export function tube(bone: Bone, color: Color, profile: readonly (readonly [radius: number, y: number])[], at: Vec = [0, 0, 0], sides = 8): Prop {
  return { bone, geometry: painted(lathe(profile, sides).translate(...at), color) };
}

/** O menor sólido que cobre os pontos: serve pra mecha, focinho e orelha. */
export function wedge(bone: Bone, color: Color, points: readonly Vec[]): Prop {
  return { bone, geometry: painted(convex(points), color) };
}

/** Os mesmos pontos dos dois lados. */
export const both = (make: (side: 1 | -1) => Prop[]): Prop[] => [...make(-1), ...make(1)];

export function model(bone: Bone, name: KitModel, at: Vec, scale: number | Vec = 1, turn: Vec = [0, 0, 0]): Prop {
  const size = typeof scale === 'number' ? ([scale, scale, scale] as const) : scale;
  const geometry = kitGeometry(name).scale(...size).rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]).translate(...at);
  return { bone, geometry };
}

/** Olhos de desenho: branco, pupila e brilho. z é a frente da cara. */
export function eyes(y: number, z: number, apart = 0.11, size = 0.08): Prop[] {
  return both((side) => [
    ball('head', 'branco', [size, size * 1.15, size * 0.45], [side * apart, y, z]),
    ball('head', 'preto', [size * 0.55, size * 0.7, size * 0.3], [side * apart * 0.9, y - size * 0.1, z - size * 0.3]),
    ball('head', 'branco', size * 0.2, [side * apart * 0.9 - size * 0.2, y + size * 0.3, z - size * 0.55], 0),
  ]);
}
