import type { SolidMaterial } from '../render/materials';
import { chamferBox, convex } from './geometry';
import type { Part } from './types';

/** Pedra que combina com cada parede, pro rodapé, as quinas e a volta dos arcos. */
const STONE_OF: Partial<Record<SolidMaterial, SolidMaterial>> = {
  brick_red: 'stone',
  plaster: 'cobblestone',
  sandstone_bricks: 'sandstone',
  sandstone: 'sandstone_bricks',
  dark_planks: 'cobblestone',
  oak_planks: 'cobblestone',
  stone: 'stone_bricks',
  stone_bricks: 'stone',
  stone_bricks_mossy: 'stone',
  tile: 'stone',
  metal: 'metal',
};

export const stoneFor = (wall: SolidMaterial): SolidMaterial => STONE_OF[wall] ?? 'stone';
export const isWood = (material: SolidMaterial): boolean => material.includes('planks') || material.includes('log');

/** Caixa sem quina cortada: encosta na vizinha sem deixar fresta. */
export const brick = (material: SolidMaterial, w: number, h: number, d: number, x = 0, y = 0, z = 0): Part => ({ geometry: chamferBox(w, h, d, 0, x, y, z), material });

/** Quanto o rodapé, o arco e a moldura saem da parede. */
export const RELIEF = 0.06;
export const PLINTH = 0.32;

/** Recuo nas pontas, pra face do rodapé não cair em cima da face da parede. */
const INSET = 0.012;

/** Rodapé de pedra dos dois lados da parede, menos onde passa a porta. */
export function plinth(wall: SolidMaterial, width: number, depth: number, gap = 0): Part[] {
  const material = stoneFor(wall);
  const side = (width - gap) / 2;
  return gap === 0
    ? [brick(material, width - INSET * 2, PLINTH, depth + RELIEF * 2)]
    : [-1, 1].map((s) => brick(material, side - INSET * 2, PLINTH, depth + RELIEF * 2, (s * (gap + side)) / 2));
}

/** Altura da pedra que fecha o muro por cima. */
export const CAP = 0.22;
const CAP_OVERHANG = 0.12;

export const capstone = (wall: SolidMaterial, width: number, top: number, depth: number): Part =>
  brick(stoneFor(wall), width, CAP, depth + CAP_OVERHANG * 2, 0, top - CAP);

const VOUSSOIRS = 7;
const RING = 0.34;
/** As pedras do arco saem mais que o rodapé e entram um pouco no vão, pra nenhuma face cair em cima da outra. */
const ARCH_RELIEF = 0.09;
const ARCH_LAP = 0.02;

/** Pedras em volta de um arco, com a do meio maior. center é a altura onde a curva começa. */
export function archStones(wall: SolidMaterial, half: number, rise: number, center: number, depth: number): Part[] {
  const material = stoneFor(wall);
  const z = depth / 2 + ARCH_RELIEF;
  const at = (angle: number, grow: number, side: number) => [Math.cos(angle) * (half + grow), center + Math.sin(angle) * (rise + grow), side * z] as const;
  const stones = Array.from({ length: VOUSSOIRS }, (_, i): Part => {
    const [from, to] = [(i / VOUSSOIRS) * Math.PI, ((i + 1) / VOUSSOIRS) * Math.PI];
    const ring = RING + (i === (VOUSSOIRS - 1) / 2 ? 0.1 : 0);
    const points = [-1, 1].flatMap((side) => [at(from, -ARCH_LAP, side), at(to, -ARCH_LAP, side), at(from, ring, side), at(to, ring, side)]);
    return { geometry: convex(points), material };
  });
  const jambs = [-1, 1].map((side) => brick(material, RING + ARCH_LAP, center, depth + ARCH_RELIEF * 2, side * (half + (RING - ARCH_LAP) / 2)));
  return [...stones, ...jambs];
}
