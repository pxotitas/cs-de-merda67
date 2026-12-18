import { box, chamferBox, seeded } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Pilha de feno oca. Esconderijo: entra agachado pela frente (norte). */
export interface Hay extends Placement {
  kind: 'hay';
}

const W = 2.8;
const D = 2.4;
const HOLE = 1.0;
const ROOF = 1.4;

export const hay: PieceKind<Hay> = {
  colliders: () => {
    const side = (W - HOLE) / 2;
    const offset = (HOLE + side) / 2;
    return [
      box(side, ROOF, D, -offset),
      box(side, ROOF, D, offset),
      box(HOLE, ROOF, 0.5, 0, 0, D / 2 - 0.25),
      box(W, 0.6, D, 0, ROOF),
    ];
  },
  build: ({ at }) => {
    const random = seeded(at[0], at[2]);
    const parts: Part[] = [];
    const bale = (w: number, h: number, d: number, x: number, y: number, z: number) =>
      parts.push({
        geometry: chamferBox(w, h, d, 0.08).rotateY((random() - 0.5) * 0.06).translate(x, y, z),
        material: 'hay',
      });
    for (const y of [0, 0.7]) {
      for (const x of [-0.97, 0.97]) {
        for (const z of [-0.6, 0.6]) bale(0.9, 0.7, 1.2, x, y, z);
      }
      bale(1.05, 0.7, 0.5, 0, y, 0.95);
    }
    for (const x of [-0.93, 0, 0.93]) bale(0.95, 0.6, D, x, ROOF, 0);
    bale(1.3, 0.5, 0.9, 0.3, ROOF + 0.58, 0.2);
    return parts;
  },
};
