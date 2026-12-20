import { collidersOf, type Piece } from '../pieces';
import { BARREL, FRAGILE } from '../sim/config';
import type { Collider } from '../sim/types';
import type { GameMap } from './types';

/** Do que a peça é feita: decide o barulho e a cor dos cacos. */
export const STUFFS = ['madeira', 'vidro', 'barro', 'plástico', 'neve', 'abóbora', 'metal', 'concreto'] as const;
export type Stuff = (typeof STUFFS)[number];

interface Break {
  health: number;
  stuff: Stuff;
  /** Não quebra com tiro: batida e explosão derrubam. voa sai rolando, e tomba cai em volta do pé. */
  knock?: 'voa' | 'tomba';
  /** Batida e explosão jogam pro alto, e só quebra (ou explode) quando cai. Com tiro quebra na hora. */
  toss?: boolean;
}

const CRATE: Break = { health: FRAGILE.caixote, stuff: 'madeira', toss: true };
const PANE: Break = { health: FRAGILE.vidro, stuff: 'vidro' };
const flies = (stuff: Stuff): Break => ({ health: Infinity, stuff, knock: 'voa' });
const topples = (stuff: Stuff): Break => ({ health: Infinity, stuff, knock: 'tomba' });
const BY_KIND: Partial<Record<Piece['kind'], Break>> = {
  barrel: { health: BARREL.health, stuff: 'madeira', toss: true },
  pot: { health: FRAGILE.vaso, stuff: 'barro', toss: true },
  chair: { health: FRAGILE.cadeira, stuff: 'plástico', toss: true },
  barTable: { health: FRAGILE.mesinha, stuff: 'plástico', toss: true },
  table: { health: FRAGILE.mesa, stuff: 'madeira', toss: true },
  bench: { health: FRAGILE.banco, stuff: 'madeira', toss: true },
  snowman: { health: FRAGILE.neve, stuff: 'neve' },
  pole: topples('concreto'),
  payphone: topples('plástico'),
  lamp: topples('metal'),
  parasol: topples('metal'),
  flag: topples('metal'),
  tomb: topples('concreto'),
};
const BY_MODEL: Partial<Record<Extract<Piece, { kind: 'prop' }>['model'], Break>> = {
  abobora: { health: FRAGILE.abobora, stuff: 'abóbora', toss: true },
  'abobora-inteira': { health: FRAGILE.abobora, stuff: 'abóbora', toss: true },
  cone: flies('plástico'),
  barreira: flies('plástico'),
  boia: flies('plástico'),
  presente: { health: FRAGILE.presente, stuff: 'madeira', toss: true },
  privada: { health: FRAGILE.privada, stuff: 'barro', toss: true },
  'boneco-de-neve': { health: FRAGILE.neve, stuff: 'neve' },
};

/** Quanto a peça aguenta, ou null se ela não quebra. */
export function breakOf(piece: Piece): Break | null {
  if (piece.steady) return null;
  if (piece.kind === 'fragile') return piece.look === 'vidro' ? PANE : CRATE;
  return (piece.kind === 'prop' ? BY_MODEL[piece.model] : BY_KIND[piece.kind]) ?? null;
}

/** O que quebra com tiro. A posição nesta lista é o número que viaja pela rede. */
export const isBreakable = (piece: Piece): boolean => breakOf(piece) !== null;
/** Carro estacionado: sai da malha do mapa porque anda. */
export const isDrivable = (piece: Piece): piece is Extract<Piece, { kind: 'car' }> => piece.kind === 'car' && !piece.steady;
/** O que nunca sai do lugar. */
export const isFixed = (piece: Piece): boolean => !isBreakable(piece) && !isDrivable(piece);
export const breakablesOf = (map: GameMap): Piece[] => map.pieces.filter(isBreakable);

/** Caixa que envolve a peça inteira. */
export function boundsOf(boxes: readonly Collider[]): Collider {
  const low = (key: 'minX' | 'minY' | 'minZ') => Math.min(...boxes.map((box) => box[key]));
  const high = (key: 'maxX' | 'maxY' | 'maxZ') => Math.max(...boxes.map((box) => box[key]));
  return { minX: low('minX'), maxX: high('maxX'), minY: low('minY'), maxY: high('maxY'), minZ: low('minZ'), maxZ: high('maxZ') };
}

export const middleOf = (box: Collider) => ({ x: (box.minX + box.maxX) / 2, y: (box.minY + box.maxY) / 2, z: (box.minZ + box.maxZ) / 2 });

/** De que era feita a peça que acabou de quebrar aqui. A rede só conta o lugar. */
export function stuffAt(map: GameMap, at: { x: number; y: number; z: number }): Stuff {
  let nearest = Infinity;
  let stuff: Stuff = 'madeira';
  for (const piece of breakablesOf(map)) {
    const { x, y, z } = middleOf(boundsOf(collidersOf(piece)));
    const distance = Math.hypot(x - at.x, y - at.y, z - at.z);
    if (distance >= nearest) continue;
    nearest = distance;
    stuff = breakOf(piece)!.stuff;
  }
  return stuff;
}
