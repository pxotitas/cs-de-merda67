import { biblioteca } from './biblioteca';
import { castelo } from './castelo';
import { cemiterio } from './cemiterio';
import { cidade } from './cidade';
import { deserto } from './deserto';
import { estadio } from './estadio';
import { favela } from './favela';
import { labirinto } from './labirinto';
import { metro } from './metro';
import { navio } from './navio';
import { neve } from './neve';
import { praia } from './praia';
import { rampas } from './rampas';
import { telhados } from './telhados';
import { torres } from './torres';
import type { GameMap } from './types';
import { vila } from './vila';

export const MAPS: readonly GameMap[] = [
  vila, favela, deserto, castelo, cidade, metro, navio, praia, neve, cemiterio, biblioteca, estadio, labirinto, telhados, torres, rampas,
];

export function findMap(id: string | null): GameMap {
  return MAPS.find((map) => map.id === id) ?? vila;
}
