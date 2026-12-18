import type { SolidMaterial } from '../render/materials';
import { convex, seeded } from './geometry';
import type { PieceKind, Placement, Size } from './types';

/** Morro em camadas pro fundo. Só visual. */
export interface Hill extends Placement {
  kind: 'hill';
  size: Size;
  /** Base, meio e topo de cada camada. */
  layers?: readonly [base: SolidMaterial, middle: SolidMaterial, top: SolidMaterial];
}

const SIDES = 9;

export const hill: PieceKind<Hill> = {
  colliders: () => [],
  build: ({ at, size: [w, h, d], layers = ['dirt', 'stone', 'grass_top'] }) => {
    const random = seeded(at[0], at[2], h);
    const tiers = 4;
    const tierHeight = h / tiers;
    return Array.from({ length: tiers }, (_, tier) => {
      const radius = 1 - tier * 0.23;
      const outline = Array.from({ length: SIDES }, (_, i) => {
        const a = (i / SIDES) * Math.PI * 2 + tier * 0.4;
        const r = (radius * (0.82 + random() * 0.3)) / 2;
        return [Math.cos(a) * r * w, Math.sin(a) * r * d] as const;
      });
      const ring = (y: number, scale: number) =>
        outline.map(([x, z]) => [x * scale, y, z * scale] as const);
      const base = tier * tierHeight;
      const grass = base + tierHeight * 0.72;
      return [
        {
          geometry: convex([...ring(base - 0.5, 1.04), ...ring(grass, 0.97)], 0.25),
          material: layers[tier < 2 ? 0 : 1],
        },
        {
          geometry: convex([...ring(grass, 1.01), ...ring(base + tierHeight, 0.95)], 0.25),
          material: layers[2],
        },
      ];
    }).flat();
  },
};
