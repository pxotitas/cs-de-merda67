import { box, chamferBox, lathe } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Canhão de muralha, apontado pro norte. */
export interface Cannon extends Placement {
  kind: 'cannon';
}

export const cannon: PieceKind<Cannon> = {
  colliders: () => [box(1, 0.75, 1.5, 0, 0, 0.1), box(0.6, 0.6, 2, 0, 0.55, -0.35)],
  build: () => [
    { geometry: chamferBox(0.6, 0.4, 1.3, 0.06, 0, 0.2, 0.1), material: 'dark_planks' },
    { geometry: lathe([[0.28, 0], [0.22, 1.5], [0.27, 1.6], [0.27, 1.75]], 8).rotateX(-Math.PI / 2).translate(0, 0.84, 0.5), material: 'gun_dark' },
    { geometry: lathe([[0.15, 0], [0.15, 0.02]], 8).rotateX(-Math.PI / 2).translate(0, 0.84, -1.26), material: 'gun_metal' },
    ...[-0.4, 0.4].flatMap((x) => [-0.3, 0.5].map((z): Part => ({ geometry: lathe([[0.26, -0.06], [0.26, 0.06]], 8).rotateZ(Math.PI / 2).translate(x, 0.26, z), material: 'oak_log_top' }))),
  ],
};
