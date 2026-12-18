import { PlaneGeometry } from 'three';
import type { SolidMaterial } from '../render/materials';
import { box, chamferBox, seeded } from './geometry';
import { painted } from './kit';
import type { Part, PieceKind, Placement, Size } from './types';

/** Prédio de fundo, com janelas. Algumas ficam com a luz acesa. */
export interface Building extends Placement {
  kind: 'building';
  size: Size;
  material: SolidMaterial;
}

const FLOOR = 3.2;
const SPACING = 2.6;
const WINDOW = [1.3, 1.5] as const;
const LIT_CHANCE = 0.22;
const OFF_WALL = 0.04;

export const building: PieceKind<Building> = {
  colliders: ({ size: [w, h, d] }) => [box(w, h, d)],
  build: ({ at, size: [w, h, d], material }) => {
    const random = seeded(at[0], at[2], h);
    const windows = [0, 1, 2, 3].flatMap((side): Part[] => {
      const [width, reach] = side % 2 ? [d, w] : [w, d];
      const columns = Math.floor((width - 1) / SPACING);
      const floors = Math.floor((h - 1) / FLOOR);
      return Array.from({ length: columns * floors }, (_, i) => {
        const x = ((i % columns) - (columns - 1) / 2) * SPACING;
        const y = 1.9 + Math.floor(i / columns) * FLOOR;
        const pane = new PlaneGeometry(...WINDOW).toNonIndexed().translate(x, y, reach / 2 + OFF_WALL).rotateY((side * Math.PI) / 2);
        return { geometry: painted(pane, random() < LIT_CHANCE ? 'amarelo' : 'grafite'), material: 'palette' };
      });
    });
    return [
      { geometry: chamferBox(w, h, d, 0.05), material },
      { geometry: chamferBox(w + 0.5, 0.5, d + 0.5, 0.05, 0, h - 0.1), material: 'stone' },
      ...windows,
    ];
  },
};
