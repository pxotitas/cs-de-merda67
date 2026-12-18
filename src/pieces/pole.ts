import { box, chamferBox, lathe } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Poste de rua com transformador. Os fios saem pra frente, até o próximo poste. */
export interface Pole extends Placement {
  kind: 'pole';
  /** Comprimento dos fios em metros. 0 é o último da fila. */
  wires?: number;
}

const HEIGHT = 6.4;
const ARM = 5.7;
const WIRES = [-0.75, -0.3, 0.3, 0.75];
const THICK = 0.04;

export const pole: PieceKind<Pole> = {
  colliders: ({ wires = 0 }) => [
    box(0.32, HEIGHT, 0.32),
    box(1.8, 0.3, 0.2, 0, ARM),
    box(0.5, 0.85, 0.5, 0.36, 4.3),
    ...(wires > 0 ? WIRES.map((x) => box(0.08, 0.08, wires, x, ARM + 0.2, -wires / 2)) : []),
  ],
  build: ({ wires = 0 }) => {
    const parts: Part[] = [
      { geometry: lathe([[0.17, 0], [0.12, HEIGHT]], 6), material: 'stone' },
      { geometry: chamferBox(1.75, 0.14, 0.14, 0.04, 0, ARM), material: 'dark_planks' },
      { geometry: lathe([[0.22, 4.32], [0.22, 5.1]], 8).translate(0.36, 0, 0), material: 'metal' },
    ];
    for (const x of WIRES) {
      parts.push({ geometry: chamferBox(0.08, 0.12, 0.08, 0.01, x, ARM + 0.13), material: 'clay' });
      if (wires > 0) parts.push({ geometry: chamferBox(THICK, THICK, wires, 0.01, x, ARM + 0.22, -wires / 2), material: 'gun_dark' });
    }
    return parts;
  },
};
