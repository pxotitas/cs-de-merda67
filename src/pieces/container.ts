import type { SolidMaterial } from '../render/materials';
import { box, chamferBox } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Contêiner oco, aberto no norte. Dá pra entrar e subir em cima. */
export interface Container extends Placement {
  kind: 'container';
  length?: number;
  paint: SolidMaterial;
}

const W = 2.5;
const H = 2.5;
const T = 0.14;

export const container: PieceKind<Container> = {
  colliders: ({ length = 6 }) => [
    box(T, H, length, -W / 2 + T / 2),
    box(T, H, length, W / 2 - T / 2),
    box(W, T, length, 0, H - T),
    box(W, H, T, 0, 0, length / 2 - T / 2),
  ],
  build: ({ length = 6, paint }) => {
    const parts: Part[] = [
      { geometry: chamferBox(T, H, length, 0.02, -W / 2 + T / 2), material: paint },
      { geometry: chamferBox(T, H, length, 0.02, W / 2 - T / 2), material: paint },
      { geometry: chamferBox(W, T, length, 0.02, 0, H - T), material: paint },
      { geometry: chamferBox(W, H, T, 0.02, 0, 0, length / 2 - T / 2), material: paint },
      { geometry: chamferBox(W - T * 2, 0.05, length - T, 0.01, 0, 0, -T / 2), material: 'dark_planks' },
    ];
    const ribs = Math.round(length / 0.75);
    for (let i = 0; i <= ribs; i++) {
      const z = -length / 2 + 0.07 + (i * (length - 0.14)) / ribs;
      for (const x of [-W / 2, W / 2]) {
        parts.push({ geometry: chamferBox(0.1, H, 0.12, 0.02, x, 0, z), material: i % ribs ? paint : 'metal' });
      }
    }
    return parts;
  },
};
