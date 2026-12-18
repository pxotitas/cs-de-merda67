import { ExtrudeGeometry, Path, Shape } from 'three';
import type { SolidMaterial } from '../render/materials';
import type { Collider } from '../sim/types';
import { box, chamferBox, projectUv } from './geometry';
import type { Part, PieceKind, Placement, Size } from './types';

/** Parede com um vão: arco, porta ou janela (quando sill > 0). */
export interface Opening extends Placement {
  kind: 'opening';
  size: Size;
  hole: { width: number; height: number; sill?: number; round?: boolean };
  material: SolidMaterial;
  trim?: SolidMaterial;
}

export const opening: PieceKind<Opening> = {
  colliders: ({ size: [w, h, d], hole }) => {
    const side = (w - hole.width) / 2;
    const offset = (hole.width + side) / 2;
    const sill = hole.sill ?? 0;
    const top = sill + hole.height;
    const parts: Collider[] = [box(side, h, d, -offset), box(side, h, d, offset)];
    if (top < h) parts.push(box(hole.width, h - top, d, 0, top));
    if (sill > 0) parts.push(box(hole.width, sill, d));
    return parts;
  },
  build: ({ size: [w, h, d], hole, material, trim }) => {
    const half = hole.width / 2;
    const sill = hole.sill ?? 0;
    const top = sill + hole.height;
    const shape = new Shape();
    shape.moveTo(-w / 2, 0).lineTo(w / 2, 0).lineTo(w / 2, h).lineTo(-w / 2, h).closePath();
    const cut = new Path();
    const bottom = sill > 0 ? sill : 0.001;
    cut.moveTo(-half, bottom);
    if (hole.round) {
      const radius = Math.min(half, hole.height * 0.5);
      for (let i = 0; i <= 6; i++) {
        const a = Math.PI - (i / 6) * Math.PI;
        cut.lineTo(Math.cos(a) * half, top - radius + Math.sin(a) * radius);
      }
    } else {
      cut.lineTo(-half, top).lineTo(half, top);
    }
    cut.lineTo(half, bottom).closePath();
    shape.holes.push(cut);

    const wall = new ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 1 });
    wall.translate(0, 0, -d / 2);
    const parts: Part[] = [{ geometry: projectUv(wall), material }];

    if (trim) {
      const t = 0.16;
      const deep = d + 0.14;
      for (const side of [-1, 1]) {
        parts.push({
          geometry: chamferBox(t, hole.height, deep, 0.03, side * (half + t / 2 - 0.02), sill),
          material: trim,
        });
      }
      parts.push({ geometry: chamferBox(hole.width + t * 3, t, deep, 0.03, 0, top - 0.02), material: trim });
      if (sill > 0) {
        parts.push({
          geometry: chamferBox(hole.width + t * 3, t, d + 0.3, 0.03, 0, sill - t + 0.02),
          material: trim,
        });
      }
    }
    return parts;
  },
};
