import type { GameMap, Team } from './types';

type Spot = readonly [x: number, y: number, z: number];

export const SITE_NAMES = ['curral', 'horta'] as const;
export interface Site {
  name: (typeof SITE_NAMES)[number];
  x: number;
  y: number;
  z: number;
}

/** Onde dá pra plantar no modo casual, na metade azul. Quem defende sempre defende a própria metade. */
const SPOTS: Record<string, readonly [Spot, Spot]> = {
  vila: [[18, 0, 17.5], [-19, 0, 16.5]],
  favela: [[21, 0, 23.5], [-21, 0, 23.5]],
  deserto: [[23, 0, 26.5], [-25, 0, 28.5]],
  castelo: [[22.5, 0, 30], [-22, 0, 30]],
  cidade: [[15, 0.06, 10.5], [-16, 0.06, 9.5]],
  navio: [[10, 0, 25.5], [-12.5, 0, 21]],
  praia: [[5, 1.4, 3.5], [-27, 0, 27.5]],
  neve: [[15.5, 0.06, 14], [-15.5, 0, 14]],
  cemiterio: [[17, 0, 20.5], [-17, 0.06, 19.8]],
  biblioteca: [[14, 0, 6.5], [-17, 0, 15.5]],
  estadio: [[12.5, 0, 21], [-19, 0, 24]],
  labirinto: [[19, 0, 25.7], [-19, 0, 25.7]],
  telhados: [[16, 0.5, 24.5], [-15.5, 1, 24]],
  torres: [[12, 0, 6.5], [-12, 0, 6.5]],
  rampas: [[9, 0, 2.5], [-16, 0, 19.5]],
  pista: [[16, 0, 14.5], [-24, 0, 24]],
  backrooms: [[18, 0, 22], [-18, 0, 22]],
  vizinhanca: [[7.4, 0, 7.6], [-7.4, 0, 29]],
};

/** Os dois lugares do lado de quem defende. O lado vermelho é o mesmo girado 180°. */
export function sitesOf(map: GameMap, attackers: Team): Site[] {
  const side = attackers === 'red' ? 1 : -1;
  return SPOTS[map.id].map(([x, y, z], i) => ({ name: SITE_NAMES[i], x: x * side, y, z: z * side }));
}

/** Onde fica a bandeira azul no rouba-bandeira, perto do spawn. */
const BASES: Record<string, Spot> = {
  vila: [0, 0, 35],
  favela: [0.5, 0, 27],
  deserto: [3, 0, 38],
  castelo: [0, 0, 31],
  cidade: [0, 0, 28],
  navio: [0, 0, 29],
  praia: [3.5, 0, 23],
  neve: [-4.5, 0, 25],
  cemiterio: [0, 0, 24],
  biblioteca: [0, 0, 20],
  estadio: [-5, 0, 31],
  labirinto: [0, 0, 24.2],
  telhados: [0, 0, 29],
  torres: [0, 0, 31],
  rampas: [0, 22, 86.5],
  pista: [0, 0, 42.5],
  backrooms: [0, 0, 30],
  vizinhanca: [0, 0, 30],
};

export function basesOf({ id }: GameMap): Record<Team, { x: number; y: number; z: number }> {
  const [x, y, z] = BASES[id];
  return { blue: { x, y, z }, red: { x: -x, y, z: -z } };
}
