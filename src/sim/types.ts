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
}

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
}
