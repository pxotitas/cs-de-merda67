import type { Car } from './cars';
import type { Shell } from './shell';
import type { Track } from './track';

export type Uphill = 'north' | 'west' | 'south' | 'east';

export interface Collider {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
  /** Se existir, o topo é inclinado: vai de minY até maxY subindo nessa direção. */
  uphill?: Uphill;
  /** É de algo que quebra: carro passa por cima. */
  fragile?: boolean;
  /** De qual carro parado é (posição em World.cars). */
  car?: number;
}

export interface PlayerInput {
  forward: number;
  right: number;
  yaw: number;
  jump: boolean;
  crouch: boolean;
  walk: boolean;
  sprint: boolean;
  fire: boolean;
  /** Mirar, ou golpe forte da faca. */
  alt: boolean;
  reload: boolean;
  /** Plantar, desarmar e chamar peixe. */
  use: boolean;
  /** Arma pedida neste tick: 1 a 5, ou 0 pra nenhuma. */
  slot: number;
}

export const IDLE_INPUT: PlayerInput = {
  forward: 0,
  right: 0,
  yaw: 0,
  jump: false,
  crouch: false,
  walk: false,
  sprint: false,
  fire: false,
  alt: false,
  reload: false,
  use: false,
  slot: 0,
};

export interface PlayerState {
  /** Posição dos pés. */
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  grounded: boolean;
  crouched: boolean;
  /** Ticks seguidos no chão, pra saber se o pulo foi emendado. */
  groundTicks: number;
  /** Fôlego pra correr, de 0 a 1. */
  stamina: number;
  /** Zerou o fôlego e ainda não recuperou o bastante. */
  winded: boolean;
  /** Em qual assento está sentado (posição em World.spots), ou -1. */
  sitting: number;
  /** A tecla de usar estava apertada no tick anterior: sentar e levantar só valem no aperto. */
  usedLast: boolean;
  /** Em qual carro está (posição em World.cars), KART, ou ON_FOOT. */
  ride: number;
  /** Qual banco do carro. 0 dirige. */
  seat: number;
  /** Ticks com o corpo pra fora da janela. Passa de LEAN.ticks pra demorar a voltar. */
  out: number;
  /** Pra onde o carro aponta. A mira é outra coisa. */
  heading: number;
  /** Volante, de -1 a 1. Atrasa em relação à tecla. */
  wheel: number;
  /** Ticks derrapando. O sinal é o lado. */
  drift: number;
  /** Ticks que faltam de turbo (a pé, é o energético), de invencível e rodando. */
  boost: number;
  star: number;
  spin: number;
}

/** Colliders separados pelo jeito de tocar: chão e parede, ou rampa de surf. */
export interface World {
  solid: readonly Collider[];
  surf: readonly Collider[];
  /** Onde dá pra sentar. */
  spots?: SitSpot[];
  /** Os carros do mapa, e as caixas dos que estão parados. Mexa por setCars. */
  cars?: Car[];
  parked?: readonly Collider[];
  /** Só nas pistas de kart: o chão é ela. */
  track?: Track;
  /** Contagem da largada: kart não sai do lugar. */
  held?: boolean;
  /** O formato desenhado do mapa. Com ele, tiro e olhar param no desenho, e não nas caixas. */
  looks?: {
    /** Chão e limite do mapa, que não têm desenho. */
    edge: readonly Collider[];
    shells: readonly Shell[];
  };
}

/** Um lugar de sentar, tirado de banco, cadeira, sofá ou privada. */
export interface SitSpot {
  x: number;
  z: number;
  /** Altura do assento. */
  y: number;
  /** O chão embaixo da peça: onde o jogador pisa ao levantar. */
  base: number;
  /** Pra onde olha quem senta encostado. */
  yaw: number;
  /** A peça quebrou: ninguém senta, e quem estava sentado levanta. */
  gone: boolean;
  /** Posição da peça em breakablesOf, ou -1 se ela não quebra. */
  piece: number;
}