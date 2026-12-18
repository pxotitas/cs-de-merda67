import { PlaneGeometry } from 'three';
import type { PictureMaterial } from '../render/materials';
import { box, chamferBox } from './geometry';
import type { PieceKind, Placement, Size } from './types';

/** Quadro ou telão. A imagem olha pro norte; a base (y) é a parte de baixo da moldura. */
export interface Picture extends Placement {
  kind: 'picture';
  size: readonly [width: number, height: number];
  image: PictureMaterial;
  frame?: Size[2];
}

export const picture: PieceKind<Picture> = {
  colliders: ({ size: [w, h], frame = 0.08 }) => (frame > 0.1 ? [box(w + 0.2, h + 0.2, frame)] : []),
  build: ({ size: [w, h], image, frame = 0.08 }) => [
    { geometry: chamferBox(w + 0.2, h + 0.2, frame, 0.03), material: frame > 0.1 ? 'metal' : 'dark_planks' },
    {
      geometry: new PlaneGeometry(w, h).toNonIndexed().rotateY(Math.PI).translate(0, h / 2 + 0.1, -frame / 2 - 0.006),
      material: image,
    },
  ],
};
