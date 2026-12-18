import { deserto } from './deserto';
import { rampas } from './rampas';
import type { GameMap } from './types';
import { vila } from './vila';

export const MAPS: readonly GameMap[] = [vila, deserto, rampas];

export function findMap(id: string | null): GameMap {
  return MAPS.find((map) => map.id === id) ?? vila;
}
