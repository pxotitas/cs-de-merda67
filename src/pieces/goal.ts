import { box, chamferBox } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Gol de futebol. A bola entra vindo do norte. Só a trave segura: rede é buraco, então gente e bala passam. */
export interface Goal extends Placement {
  kind: 'goal';
}

export const goal: PieceKind<Goal> = {
  colliders: () => [
    ...[-3, 3].map((x) => box(0.16, 2.3, 0.16, x)),
    box(6.16, 0.16, 0.16, 0, 2.24),
  ],
  build: () => [
    ...[-3, 3].map((x): Part => ({ geometry: chamferBox(0.14, 2.3, 0.14, 0.04, x), material: 'wool_white' })),
    { geometry: chamferBox(6.14, 0.14, 0.14, 0.04, 0, 2.26), material: 'wool_white' },
    ...Array.from({ length: 13 }, (_, i): Part => ({ geometry: chamferBox(0.03, 2.2, 0.03, 0.01, -3 + i * 0.5, 0, 1.6), material: 'wool_white', soft: true })),
    ...[0.5, 1, 1.5, 2.17].map((y): Part => ({ geometry: chamferBox(6, 0.03, 0.03, 0.01, 0, y, 1.6), material: 'wool_white', soft: true })),
    ...[-3, 3].flatMap((x) => [0.5, 1, 1.5, 2.17].map((y): Part => ({ geometry: chamferBox(0.03, 0.03, 1.5, 0.01, x, y, 0.8), material: 'wool_white', soft: true }))),
  ],
};
