import type { Shell } from './shell';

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
}

/** Colliders separados pelo jeito de tocar: chão e parede, ou rampa de surf. */
export interface World {
  solid: readonly Collider[];
  surf: readonly Collider[];
  /** O formato desenhado do mapa. Com ele, tiro e olhar param no desenho, e não nas caixas. */
  looks?: {
    /** Chão e limite do mapa, que não têm desenho. */
    edge: readonly Collider[];
    shells: readonly Shell[];
  };
}
