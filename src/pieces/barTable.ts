import { box, chamferBox, lathe } from './geometry';
import type { Part, PieceKind, Placement } from './types';

/** Mesa de boteco, de plástico, com uma garrafa e dois copos. */
export interface BarTable extends Placement {
  kind: 'barTable';
}

export const BAR_TABLE_TOP = 0.74;
const SIDE = 0.8;
const LEG = 0.34;

export const barTable: PieceKind<BarTable> = {
  colliders: () => [box(SIDE, BAR_TABLE_TOP, SIDE), box(0.12, 0.34, 0.12, -0.2, BAR_TABLE_TOP, -0.16)],
  build: () => {
    const parts: Part[] = [
      { geometry: chamferBox(SIDE, 0.07, SIDE, 0.04, 0, BAR_TABLE_TOP - 0.07), material: 'plastic_yellow' },
      { geometry: lathe([[0.05, 0], [0.05, 0.2], [0.02, 0.26], [0.02, 0.33]], 6).translate(-0.2, BAR_TABLE_TOP, -0.16), material: 'barrel' },
    ];
    for (const [x, z] of [[0.22, -0.2], [0.24, 0.22]]) {
      parts.push({ geometry: lathe([[0.03, 0], [0.04, 0.1]], 6).translate(x, BAR_TABLE_TOP, z), material: 'wool_white' });
    }
    for (const x of [-LEG, LEG]) {
      for (const z of [-LEG, LEG]) parts.push({ geometry: chamferBox(0.06, BAR_TABLE_TOP - 0.07, 0.06, 0.01, x, 0, z), material: 'plastic_yellow' });
    }
    return parts;
  },
};
