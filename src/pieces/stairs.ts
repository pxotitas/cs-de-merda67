import type { SolidMaterial } from '../render/materials';
import { box, convex } from './geometry';
import { brick, isWood, stoneFor } from './masonry';
import type { Part, PieceKind, Placement, Size } from './types';

/** Sobe para o norte. O collider é uma rampa lisa, pra câmera não tremer. smooth é rampa de tábua. */
export interface Stairs extends Placement {
  kind: 'stairs';
  size: Size;
  material: SolidMaterial;
  smooth?: boolean;
}

const RISER = 0.25;
const TREAD = 0.07;
const NOSING = 0.04;
const PLANK = 0.42;
const DECK = 0.1;

export const stairs: PieceKind<Stairs> = {
  colliders: ({ size: [w, h, d] }) => [{ ...box(w, h, d), uphill: 'north' }],
  build: ({ size, material, smooth }) => (smooth ? planks(size, material) : steps(size, material)),
};

function steps([w, h, d]: Size, material: SolidMaterial): Part[] {
  const count = Math.max(1, Math.round(h / RISER));
  const rise = h / count;
  const run = d / count;
  const body = isWood(material) ? 'dark_planks' : material;
  const tread = isWood(material) ? 'oak_planks' : stoneFor(material);
  return Array.from({ length: count }, (_, i) => i).flatMap((i) => {
    const z = d / 2 - run * (i + 0.5);
    return [brick(body, w - 0.04, rise * (i + 1) - TREAD, run, 0, 0, z), brick(tread, w, TREAD, run + NOSING, 0, rise * (i + 1) - TREAD, z + NOSING / 2)];
  });
}

/** Tábuas atravessadas sobre um miolo mais estreito, com uma viga de cada lado. */
function planks([w, h, d]: Size, material: SolidMaterial): Part[] {
  const count = Math.max(2, Math.round(Math.hypot(h, d) / PLANK));
  const at = (t: number, drop: number, x: number) => [x, Math.max(0, h * t - drop), d / 2 - d * t] as const;
  const slice = (half: number, from: number, to: number, top: number, bottom: number, x = 0) =>
    convex([-half, half].flatMap((side) => [at(from, top, x + side), at(to, top, x + side), at(from, bottom, x + side), at(to, bottom, x + side)]));
  const core = convex([-1, 1].flatMap((side) => {
    const x = side * (w / 2 - 0.16);
    return [[x, 0, d / 2], [x, 0, -d / 2], [x, h - DECK, -d / 2]] as [number, number, number][];
  }));
  return [
    { geometry: core, material: 'dark_planks' },
    ...[-1, 1].map((side): Part => ({ geometry: slice(0.06, 0.02, 1, DECK, DECK + 0.22, side * (w / 2 - 0.1)), material: 'dark_planks' })),
    ...Array.from({ length: count }, (_, i): Part => ({ geometry: slice(w / 2, i / count + 0.012 / d, (i + 1) / count - 0.06 / d, 0, DECK), material })),
  ];
}
