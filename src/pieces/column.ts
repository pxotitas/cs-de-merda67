import type { SolidMaterial } from '../render/materials';
import { chamferBox, lathe, octagon } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Coluna de ruína. Com broken, o topo é quebrado e sem capitel. */
export interface Column extends Placement {
  kind: 'column';
  height: number;
  material: SolidMaterial;
  broken?: boolean;
}

export const column: PieceKind<Column> = {
  colliders: ({ height }) => [...octagon(0.55, 0.3), ...octagon(0.42, height)],
  build: ({ height, material, broken }) => {
    const parts: Part[] = [
      { geometry: chamferBox(1.1, 0.3, 1.1, 0.06), material },
      { geometry: lathe([[0.42, 0.28], [0.36, broken ? height - 0.35 : height]], 8), material },
    ];
    if (broken) parts.push({ geometry: lathe([[0.36, height - 0.4], [0.12, height]], 5), material });
    else parts.push({ geometry: chamferBox(1, 0.3, 1, 0.08, 0, height - 0.3), material });
    return parts;
  },
};
