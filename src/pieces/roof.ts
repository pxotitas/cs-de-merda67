import type { SolidMaterial } from '../render/materials';
import { box, convex } from './geometry';
import { brick, RELIEF } from './masonry';
import type { Part, PieceKind, Placement, Size } from './types';

/** Telhado de duas águas, com a cumeeira no eixo norte-sul. */
export interface Roof extends Placement {
  kind: 'roof';
  size: Size;
  material: SolidMaterial;
  gable: SolidMaterial;
}

type Point = readonly [x: number, y: number, z: number];

/** Quanto o beiral passa da parede. Quem monta a casa soma isto ao tamanho dela. */
export const EAVES = { side: 0.7, end: 0.6 };
const COURSE = 0.62;
const TILE = 0.1;
const DECK = 0.1;
const BOARD = 0.08;
const RAFTER_GAP = 1.3;

/** Chapa deitada na água do telhado, entre duas distâncias do beiral. lift é a altura acima da linha do telhado. O beiral é cortado reto embaixo, e nada passa da base. */
function sheet(side: number, half: number, h: number, [from, to]: readonly [number, number], [z0, z1]: readonly [number, number], low: readonly [number, number], high: readonly [number, number]): Part['geometry'] {
  const at = (t: number, lift: number, z: number): Point => [side * half * (1 - t), Math.max(0, h * t + lift), z];
  return convex([z0, z1].flatMap((z) => [at(from, low[0], z), at(from, low[1], z), at(to, high[0], z), at(to, high[1], z)]));
}

export const roof: PieceKind<Roof> = {
  colliders: ({ size: [w, h, d] }) => [
    { ...box(w / 2, h, d, -w / 4), uphill: 'east' },
    { ...box(w / 2, h, d, w / 4), uphill: 'west' },
  ],
  build: ({ size: [w, h, d], material, gable }) => {
    const half = w / 2;
    const slope = Math.hypot(half, h);
    const courses = Math.max(2, Math.round(slope / COURSE));
    const ends = [-d / 2, d / 2] as const;
    const parts: Part[] = [];
    for (const side of [-1, 1]) {
      parts.push({ geometry: sheet(side, half, h, [0.01, 1], ends, [-DECK - TILE, -TILE], [-DECK - TILE, -TILE]), material: 'dark_planks' });
      // Cada fileira de telha levanta na ponta de baixo e passa por cima da anterior.
      for (let i = 0; i < courses; i++) {
        parts.push({ geometry: sheet(side, half, h, [i / courses, Math.min(1, (i + 1.12) / courses)], [ends[0] - 0.05, ends[1] + 0.05], [-TILE, 0.02], [-TILE, -TILE * 0.5]), material });
      }
      // Tábua de acabamento nas duas pontas.
      for (const end of [-1, 1]) {
        const z = end * (d / 2 + 0.05 + BOARD / 2);
        parts.push({ geometry: sheet(side, half, h, [0, 1], [z - BOARD / 2, z + BOARD / 2], [-0.26, 0.04], [-0.26, 0.04]), material: 'dark_planks' });
      }
    }
    const rafters = Math.max(2, Math.round((d - EAVES.end * 2) / RAFTER_GAP));
    const wallX = half - EAVES.side;
    const hasRafters = 0.34 / h < (EAVES.side * 0.8) / half;
    for (let i = 0; i <= rafters && hasRafters; i++) {
      const z = -d / 2 + EAVES.end + ((d - EAVES.end * 2) * i) / rafters;
      for (const side of [-1, 1]) {
        parts.push({ geometry: sheet(side, half, h, [0.34 / h, (EAVES.side + 0.1) / half], [z - 0.06, z + 0.06], [-0.32, -0.19], [-0.32, -0.19]), material: 'oak_planks' });
      }
    }
    // O miolo fecha a parede de cima: sobe do alto da casa até encostar no forro.
    const wallZ = d / 2 - EAVES.end;
    const under = (x: number) => h * (1 - x / half) - DECK - TILE + 0.02;
    const gables = [-wallZ, wallZ].flatMap((z): Point[] => [[-wallX, 0, z], [wallX, 0, z], [-wallX, Math.max(0.02, under(wallX)), z], [wallX, Math.max(0.02, under(wallX)), z], [0, under(0), z]]);
    parts.push({ geometry: convex(gables), material: gable }, brick('dark_planks', 0.3, 0.14, d + 0.3, 0, h - 0.07));
    if (h > 1.6) for (const end of [-1, 1]) parts.push(...vent(end * wallZ, h));
    return parts;
  },
};

/** Respiro de madeira no meio do oitão. */
function vent(z: number, h: number): Part[] {
  const [w, tall, y] = [0.7, 0.6, h * 0.3];
  return [
    brick('dark_planks', w + 0.2, tall + 0.2, RELIEF * 2, 0, y - 0.1, z),
    ...[0.06, 0.24, 0.42].map((up) => brick('oak_planks', w, 0.12, RELIEF * 2 + 0.06, 0, y + up, z)),
  ];
}
