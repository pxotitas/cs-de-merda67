import type { Piece } from '../../pieces';

/** Lado do terreno de cada quarteirão. O que ele monta cabe em LOT - 1, pra sempre sobrar rua. */
export const LOT = 11;
/** Monta um quarteirão em volta de um ponto. */
export type Lot = (x: number, z: number) => Piece[];

/** Quantos metros dois quarteirões somam em cada lado do mapa. */
export const WIDER = LOT * 2;

/**
 * Enche as duas faixas novas, leste e oeste, da metade azul.
 * x é onde o mapa antigo acabava, e rows são os centros em z. lots se repetem na ordem.
 */
export function outskirts(x: number, rows: readonly number[], lots: readonly Lot[]): Piece[] {
  const centers = [1, -1].flatMap((side) => [0.5, 1.5].flatMap((column) => rows.map((z) => [side * (x + column * LOT), z] as const)));
  return centers.flatMap(([cx, cz], i) => lots[i % lots.length](cx, cz));
}
