import type { SolidMaterial } from '../render/materials';
import { box } from './geometry';
import { brick, isWood, stoneFor, PLINTH } from './masonry';
import type { Part, PieceKind, Placement } from './types';

/** Quina de casa, inteira do chão ao telhado. Madeira vira esteio; pedra vira blocos desencontrados. */
export interface Corner extends Placement {
  kind: 'corner';
  height: number;
  material: SolidMaterial;
}

const SIDE = 0.56;
const COURSE = 0.42;

export const corner: PieceKind<Corner> = {
  colliders: ({ height }) => [box(SIDE, height, SIDE)],
  build: ({ height: full, material }) => {
    // Para um dedo antes do alto da parede, senão os dois topos brigam.
    const height = full - 0.012;
    const foot = brick(isWood(material) ? 'cobblestone' : stoneFor(material), SIDE + 0.08, PLINTH + 0.04, SIDE + 0.08);
    if (isWood(material)) return [foot, brick(material, SIDE - 0.04, height, SIDE - 0.04), brick(material, SIDE + 0.06, 0.2, SIDE + 0.06, 0, height - 0.2)];
    const count = Math.round((height - PLINTH) / COURSE);
    const step = (height - PLINTH) / count;
    const stones = Array.from({ length: count }, (_, i): Part => {
      const [w, d] = i % 2 ? [SIDE, SIDE - 0.06] : [SIDE - 0.06, SIDE];
      return brick(material, w, step, d, 0, PLINTH + i * step);
    });
    return [foot, ...stones];
  },
};
