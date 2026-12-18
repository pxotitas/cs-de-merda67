import type { SolidMaterial } from '../render/materials';
import { box, chamferBox } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Esconderijo: a frente (norte) é só uma cortina, dá pra entrar e espiar pela fresta. */
export interface Wardrobe extends Placement {
  kind: 'wardrobe';
  cloth: SolidMaterial;
}

const W = 1.6;
const H = 2.35;
const D = 1.1;

export const wardrobe: PieceKind<Wardrobe> = {
  colliders: () => [
    box(0.1, H, D, -W / 2 + 0.05),
    box(0.1, H, D, W / 2 - 0.05),
    box(W, H, 0.1, 0, 0, D / 2 - 0.05),
    box(W, 0.15, D, 0, H - 0.15),
  ],
  build: ({ cloth }) => {
    const parts: Part[] = [
      { geometry: chamferBox(0.1, H, D, 0.02, -W / 2 + 0.05), material: 'dark_planks' },
      { geometry: chamferBox(0.1, H, D, 0.02, W / 2 - 0.05), material: 'dark_planks' },
      { geometry: chamferBox(W - 0.18, H, 0.1, 0.02, 0, 0, D / 2 - 0.07), material: 'oak_planks' },
      { geometry: chamferBox(W + 0.14, 0.18, D + 0.14, 0.06, 0, H - 0.15), material: 'dark_planks' },
    ];
    for (const x of [-0.6, -0.37, -0.15, 0.2, 0.42, 0.62]) {
      parts.push({ geometry: chamferBox(0.2, H - 0.3, 0.07, 0.03, x, 0.14, -D / 2 + (x * 10) % 0.06), material: cloth, soft: true });
    }
    return parts;
  },
};
