import type { SolidMaterial } from '../render/materials';
import type { Collider } from '../sim/types';
import { box } from './geometry';
import { brick } from './masonry';
import type { PieceKind, Placement, Size } from './types';

export type Edge = 'north' | 'south' | 'east' | 'west';

/** Faixa em volta de um retângulo: cinta entre andares, mureta ou arremate. As pontas se encostam sem passar uma da outra. */
export interface Ring extends Placement {
  kind: 'ring';
  size: Size;
  thick: number;
  material: SolidMaterial;
  /** Lados que ficam abertos. */
  open?: readonly Edge[];
}

/** Norte e sul vão de ponta a ponta; leste e oeste cabem entre eles, ou até a beirada se o vizinho for aberto. */
export function ringBars({ size: [w, h, d], thick, open = [] }: Pick<Ring, 'size' | 'thick' | 'open'>): Collider[] {
  const has = (edge: Edge) => !open.includes(edge);
  const from = -d / 2 + (has('north') ? thick : 0);
  const to = d / 2 - (has('south') ? thick : 0);
  return [
    ...(has('north') ? [box(w, h, thick, 0, 0, -(d - thick) / 2)] : []),
    ...(has('south') ? [box(w, h, thick, 0, 0, (d - thick) / 2)] : []),
    ...([['west', -1], ['east', 1]] as const).filter(([edge]) => has(edge)).map(([, side]) => box(thick, h, to - from, (side * (w - thick)) / 2, 0, (from + to) / 2)),
  ];
}

export const ring: PieceKind<Ring> = {
  colliders: ringBars,
  build: (piece) => ringBars(piece).map((c) => brick(piece.material, c.maxX - c.minX, c.maxY - c.minY, c.maxZ - c.minZ, (c.minX + c.maxX) / 2, 0, (c.minZ + c.maxZ) / 2)),
};
