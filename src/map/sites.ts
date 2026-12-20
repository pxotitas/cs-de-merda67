import type { GameMap, Team } from './types';

type Spot = readonly [x: number, y: number, z: number];

export interface Site {
  /** Com o artigo na frente: "o píer". */
  name: string;
  letter: 'a' | 'b';
  x: number;
  y: number;
  z: number;
}

/**
 * Onde dá pra plantar no casual, na metade azul. Quem ataca nasce sempre na vermelha.
 * Cada par fica em dois pontos conhecidos do mapa, em lados opostos, pra defesa ter que se dividir.
 */
const SPOTS: Record<string, readonly [readonly [string, ...Spot], readonly [string, ...Spot]]> = {
  vila: [['a igreja', 17, 0.06, 24.5], ['o cemitério', -24, 0, 10.5]],
  favela: [['o campinho', 30, 0, 14.5], ['a obra', -39, 0, 15.5]],
  deserto: [['o pátio', 30, 0, 7.5], ['o bazar', -25, 0, 28.5]],
  castelo: [['o cerco', 30, 0, 12.5], ['o acampamento', -32, 0, 13.5]],
  cidade: [['o estacionamento', 34, 0, 15.5], ['a feira', -42, 0, 4.5]],
  navio: [['a carga', 10, 0, 25.5], ['a proa', -11, 0, 4.5]],
  praia: [['o píer', 17, 1.4, 4.5], ['o posto', -35, 0, 10.5]],
  neve: [['o forte', 41, 0, 15.5], ['o trenó', -34, 0, 5.5]],
  cemiterio: [['a ruína', 43, 0, 12.5], ['a capela', -15, 0.06, 19.5]],
  biblioteca: [['a sala de leitura', 35, 0, 1.5], ['o sofá', -34, 0, 13.5]],
  estadio: [['o ferro-velho', 41, 0, 24.5], ['a pelada', -31, 0, 4.5]],
  labirinto: [['o fundo', 27, 0, 12.3], ['a entrada', -16, 0, 27.3]],
  telhados: [['a caixa d’água', 16, 0.5, 24.5], ['o terraço', -14, 0.5, 5.5]],
  torres: [['o leste', 12, 0, 5.5], ['o oeste', -12, 0, 5.5]],
  rampas: [['o vale', 9.5, 0, 2], ['a subida', -16.5, 0, 20]],
  pista: [['a oficina', 7, 0.06, 10.5], ['a curva', -25, 0, 23.5]],
  backrooms: [['o beco', 27, 0, 16.5], ['o salão', -22, 0, 31.5]],
  construcao: [['a torre', 23, 0, 24], ['a garagem', -22.5, 0.06, 5.6]],
  egito: [['o templo', 34, 0.06, 24], ['o oásis', -34, 0, 20.5]],
  vizinhanca: [['o pátio', -8, 0, 13.5], ['os fundos', 26, 0, 28.5]],
};

const LETTERS = ['a', 'b'] as const;

/** De que lado do mapa nasce quem ataca. Quando os papéis trocam, quem troca de lado são os times. */
export const ATTACK_SIDE: Team = 'red';

export const sitesOf = (map: GameMap): Site[] => SPOTS[map.id].map(([name, x, y, z], i) => ({ name, letter: LETTERS[i], x, y, z }));

/** "pro píer", "pra igreja", "pros fundos". */
export const towards = (name: string): string => name.replace(/^o/, 'pro').replace(/^a/, 'pra');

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
  egito: [0, 0, 33],
  construcao: [0, 0, 32],
};

export function basesOf({ id }: GameMap): Record<Team, { x: number; y: number; z: number }> {
  const [x, y, z] = BASES[id];
  return { blue: { x, y, z }, red: { x: -x, y, z: -z } };
}
