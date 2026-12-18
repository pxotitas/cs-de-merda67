import { box, chamferBox, projectUv } from './geometry';
import type { Part, PieceKind, Placement, Size } from './types';

/** Quebra com tiro ou explosão, então não entra na malha do mapa. */
export interface Fragile extends Placement {
  kind: 'fragile';
  look: 'caixote' | 'vidro';
  size: Size;
}

const POST = 0.1;
/** Quanto as ripas ficam pra dentro dos cantos. */
const INSET = 0.03;

function slats([w, h, d]: Size): Part[] {
  return [
    { geometry: projectUv(chamferBox(w - INSET * 2, h - INSET, d - INSET * 2, 0)), material: 'oak_planks' },
    ...[-1, 1].flatMap((x) => [-1, 1].map((z): Part => ({ geometry: chamferBox(POST, h, POST, 0, (x * (w - POST)) / 2, 0, (z * (d - POST)) / 2), material: 'dark_planks' }))),
    ...[-1, 1].map((z): Part => ({ geometry: chamferBox(w, POST, INSET * 2, 0, 0, h / 2 - POST / 2, (z * (d - INSET * 2)) / 2), material: 'dark_planks' })),
    ...[-1, 1].map((x): Part => ({ geometry: chamferBox(INSET * 2, POST, d, 0, (x * (w - INSET * 2)) / 2, h / 2 - POST / 2), material: 'dark_planks' })),
  ];
}

export const fragile: PieceKind<Fragile> = {
  colliders: ({ size }) => [box(...size)],
  build: ({ look, size }) => (look === 'vidro' ? [{ geometry: projectUv(chamferBox(...size, 0)), material: 'glass' }] : slats(size)),
};
