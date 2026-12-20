import type { Piece } from '../pieces';
import type { Placement } from '../pieces/types';
import type { SolidMaterial } from '../render/materials';
import type { Snack } from '../sim/snacks';
import type { TrackPlan } from '../sim/track';

export type Team = 'blue' | 'red';

export interface Spawn {
  team: Team;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

export interface Atmosphere {
  horizon: string;
  zenith: string;
  sun: string;
  sunPower: number;
  ambient: string;
  bounce: string;
  fog: readonly [near: number, far: number];
  /** Multiplica a luz ambiente. Lugar fechado precisa de mais, porque o sol não entra. */
  boost?: number;
}

export interface GameMap {
  id: string;
  name: string;
  about: string;
  /** Peças com collider, dentro da área jogável. */
  pieces: Piece[];
  /** Cenário de fora da barreira, sem collider. */
  scenery: Piece[];
  /** Paredes onde os quadros podem aparecer. A cada partida, alguns são sorteados. */
  posterSpots: Placement[];
  /** Comida que cura. No máximo 30: cada uma é um bit na rede. */
  snacks: Snack[];
  spawns: Spawn[];
  /** Metade da área jogável. Uma barreira invisível fecha esse limite. */
  halfSize: readonly [x: number, z: number];
  /** Material do chão, ou null pra mapa suspenso. */
  ground: SolidMaterial | null;
  /** Abaixo dessa altura o jogador volta pro spawn. */
  voidY: number;
  atmosphere: Atmosphere;
  /** Fechado: a noite de fora não apaga a luz de dentro. */
  indoor?: boolean;
  /** As lâmpadas zumbem. */
  buzzing?: boolean;
  /** Quadro, sol e lua revidam quando levam tiro. */
  haunted?: boolean;
  /** Pontos por onde passeiam as imagens de ROAMER_PICTURES: x e z. Elas andam em linha reta entre os que se enxergam. */
  patrol?: readonly (readonly [x: number, z: number])[];
  /** Pista do modo kart. Nela, o chão é o traçado, e não as caixas. */
  track?: TrackPlan;
}
