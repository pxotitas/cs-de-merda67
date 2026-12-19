import { loadText, saveText } from '../browser/storage';
import { SLOTS, type Slot } from '../sim/weapons';

const KEY = 'hotbar';

/** Que tipo de arma fica em cada posição da barra. A regra do jogo não muda: só a tecla e o desenho. */
export type HotbarOrder = readonly Slot[];
export const DEFAULT_ORDER: HotbarOrder = [0, 1, 2, 3, 4];

/** Só vale se tiver os cinco lugares, um de cada. */
export function cleanOrder(data: unknown): HotbarOrder {
  const valid = Array.isArray(data) && data.length === SLOTS && DEFAULT_ORDER.every((slot) => data.includes(slot));
  return valid ? (data as Slot[]) : DEFAULT_ORDER;
}

export function swapPlaces(order: HotbarOrder, a: number, b: number): HotbarOrder {
  const next = [...order];
  [next[a], next[b]] = [next[b], next[a]];
  return next;
}

export function loadOrder(): HotbarOrder {
  try {
    return cleanOrder(JSON.parse(loadText(KEY) ?? 'null'));
  } catch {
    return DEFAULT_ORDER;
  }
}

export const saveOrder = (order: HotbarOrder): void => saveText(KEY, JSON.stringify(order));
