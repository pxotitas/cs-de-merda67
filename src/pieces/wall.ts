import type { SolidMaterial } from '../render/materials';
import { box } from './geometry';
import { brick, CAP, capstone, plinth } from './masonry';
import type { PieceKind, Placement, Size } from './types';

/** Parede ou muro liso, com rodapé. cap põe uma pedra por cima, pros muros de fora. */
export interface Wall extends Placement {
  kind: 'wall';
  size: Size;
  material: SolidMaterial;
  cap?: boolean;
  /** Parede de andar de cima: sem rodapé. */
  raised?: boolean;
}

export const wall: PieceKind<Wall> = {
  colliders: ({ size: [w, h, d] }) => [box(w, h, d)],
  build: ({ size: [w, h, d], material, cap, raised }) => [
    brick(material, w, cap ? h - CAP : h, d),
    ...(raised ? [] : plinth(material, w, d)),
    ...(cap ? [capstone(material, w, h, d)] : []),
  ],
};
