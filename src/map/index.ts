import { TRACKS } from '../kart/tracks';
import { backrooms } from './backrooms';
import { biblioteca } from './biblioteca';
import { castelo } from './castelo';
import { cemiterio } from './cemiterio';
import { cidade } from './cidade';
import { construcao } from './construcao';
import { deserto } from './deserto';
import { estadio } from './estadio';
import { favela } from './favela';
import { labirinto } from './labirinto';
import { navio } from './navio';
import { neve } from './neve';
import { pista } from './pista';
import { praia } from './praia';
import { rampas } from './rampas';
import { telhados } from './telhados';
import { torres } from './torres';
import type { GameMap } from './types';
import { vila } from './vila';
import { vizinhanca } from './vizinhanca';

export const MAPS: readonly GameMap[] = [
  construcao, vizinhanca, favela, backrooms, vila, deserto, castelo, cidade, navio, praia, neve, cemiterio, biblioteca, estadio, labirinto, telhados, torres, rampas, pista,
];

/** Os que aparecem grandes, no alto da lista. */
export const FEATURED: ReadonlySet<string> = new Set(['construcao', 'vizinhanca', 'favela', 'backrooms']);

/** Cada modo tem os seus mapas: kart só corre em pista, e o resto não passa nela. */
export const mapsFor = (mode: string): readonly GameMap[] => (mode === 'kart' ? TRACKS : MAPS);

export function findMap(id: string | null): GameMap {
  return [...MAPS, ...TRACKS].find((map) => map.id === id) ?? vila;
}
