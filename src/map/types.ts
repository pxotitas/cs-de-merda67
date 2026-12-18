import type { Piece } from '../pieces';

export type Team = 'blue' | 'red';

export interface Spawn {
  team: Team;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface GameMap {
  name: string;
  /** Peças com collider, dentro da área jogável. */
  pieces: Piece[];
  /** Cenário de fora do muro, sem collider. */
  scenery: Piece[];
  spawns: Spawn[];
  /** Metade do tamanho da área jogável. */
  halfSize: readonly [x: number, z: number];
}
