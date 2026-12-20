/** O que um projétil encontrou no fim do caminho. */
export type Surface = 'air' | 'wall' | 'body';

export interface ShotEnd {
  x: number;
  y: number;
  z: number;
  surface: Surface;
}

/** Um tiro pra mostrar: som, clarão, rastro e marca na parede. */
export interface ShotEvent {
  shooter: number;
  weapon: number;
  ends: ShotEnd[];
}

export interface HurtEvent {
  attacker: number;
  damage: number;
}

export interface HitEvent {
  victim: number;
  damage: number;
  head: boolean;
}

export interface KillEvent {
  killer: number;
  victim: number;
  weapon: number;
  head: boolean;
  /** Posição em PICTURES, quando foi uma imagem que pegou. */
  picture?: number;
}

/** Algo que voava chegou no fim: explodiu, cegou, fez fumaça ou cravou. */
export interface BlastEvent {
  weapon: number;
  x: number;
  y: number;
  z: number;
}

export interface CombatHooks {
  onBlast(event: BlastEvent): void;
  onShot(event: ShotEvent): void;
  /** O jogador daqui levou dano. */
  onHurt(event: HurtEvent): void;
  /** O jogador daqui acertou alguém. */
  onHit(event: HitEvent): void;
  onKill(event: KillEvent): void;
}
