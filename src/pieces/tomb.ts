import { box, chamferBox, seeded } from './geometry';
import { kitColliders, kitGeometry, type KitModel } from './kit';
import type { PieceKind, Placement } from './types';

export interface Tomb extends Placement {
  kind: 'tomb';
}

const STONES: readonly KitModel[] = ['lapide-redonda', 'lapide-cruz', 'lapide-larga', 'lapide-quebrada'];

/** A lápide sai do lugar onde está, pra ser a mesma na colisão e no desenho de todo mundo. */
const stoneAt = ([x, , z]: Placement['at']): KitModel => STONES[Math.floor(seeded(x, z)() * STONES.length)];

export const tomb: PieceKind<Tomb> = {
  colliders: ({ at }) => [...kitColliders(stoneAt(at)), box(0.9, 0.2, 1.5, 0, 0, -1)],
  build: ({ at }) => [
    { geometry: kitGeometry(stoneAt(at)), material: 'palette' },
    { geometry: chamferBox(0.9, 0.16, 1.5, 0.05, 0, 0, -1), material: 'dirt' },
  ],
};
