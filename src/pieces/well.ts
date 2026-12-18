import type { SolidMaterial } from '../render/materials';
import { box, chamferBox, lathe } from './geometry';
import type { Part, PieceKind, Placement } from './types';

export interface Well extends Placement {
  kind: 'well';
  stone: SolidMaterial;
}

const SIDES = 8;

export const well: PieceKind<Well> = {
  colliders: () => [box(1.9, 0.9, 1.9), box(0.16, 2.4, 0.16, -0.85), box(0.16, 2.4, 0.16, 0.85)],
  build: ({ stone }) => {
    const parts: Part[] = Array.from({ length: SIDES }, (_, i) => ({
      geometry: chamferBox(0.86, 0.9, 0.3, 0.06, 0, 0, 0.82).rotateY((i / SIDES) * Math.PI * 2),
      material: stone,
    }));
    parts.push({ geometry: lathe([[0.75, 0.1], [0.75, 0.4]], SIDES), material: 'water' });
    for (const x of [-0.85, 0.85]) parts.push({ geometry: chamferBox(0.15, 2.4, 0.15, 0.03, x), material: 'dark_planks' });
    parts.push(
      { geometry: lathe([[0.1, -0.9], [0.1, 0.9]], 6).rotateZ(Math.PI / 2).translate(0, 1.9, 0), material: 'oak_log_side' },
      { geometry: lathe([[0.02, 1.2], [0.02, 1.9]], 5), material: 'burlap' },
      { geometry: lathe([[0.14, 1], [0.19, 1.3]], 8), material: 'oak_planks' },
      { geometry: lathe([[1.5, 2.35], [1.45, 2.45], [0.08, 3.2]], 4).rotateY(0), material: 'roof_tiles' },
    );
    return parts;
  },
};
