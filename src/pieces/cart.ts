import type { SolidMaterial } from '../render/materials';
import { box, chamferBox, convex, lathe } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Carroça com carga. Os varais apontam pro norte. */
export interface Cart extends Placement {
  kind: 'cart';
  load: SolidMaterial;
}

/** Varal: sai de baixo do assoalho e encosta a ponta no chão. */
const shaft = (x: number) =>
  convex([-0.05, 0.05].flatMap((side) => [[-0.9, 0.42], [-0.9, 0.52], [-2.35, 0], [-2.35, 0.1]].map(([z, y]): [number, number, number] => [x + side, y, z])));

export const cart: PieceKind<Cart> = {
  colliders: () => [box(1.5, 1.35, 2.2), box(1.9, 0.9, 0.9, 0, 0, 0.3), box(1.1, 0.45, 1.3, 0, 0, -1.7)],
  build: ({ load }) => {
    const parts: Part[] = [
      { geometry: chamferBox(1.4, 0.14, 2.2, 0.03, 0, 0.5), material: 'oak_planks' },
      { geometry: chamferBox(0.1, 0.45, 2.2, 0.03, -0.7, 0.6), material: 'dark_planks' },
      { geometry: chamferBox(0.1, 0.45, 2.2, 0.03, 0.7, 0.6), material: 'dark_planks' },
      { geometry: chamferBox(1.4, 0.45, 0.1, 0.03, 0, 0.6, 1.05), material: 'dark_planks' },
      { geometry: chamferBox(1.2, 0.7, 1.7, 0.22, 0, 0.62, 0.1), material: load },
    ];
    for (const side of [-1, 1]) {
      const wheel = (r: number, w: number) =>
        lathe([[r, -w / 2], [r, w / 2]], 10).rotateZ(Math.PI / 2).translate(side * 0.86, 0.5, 0.3);
      parts.push(
        { geometry: wheel(0.5, 0.1), material: 'dark_planks' },
        { geometry: wheel(0.36, 0.13), material: 'oak_planks' },
        { geometry: wheel(0.1, 0.22), material: 'metal' },
        { geometry: shaft(side * 0.5), material: 'dark_planks' },
      );
    }
    return parts;
  },
};
