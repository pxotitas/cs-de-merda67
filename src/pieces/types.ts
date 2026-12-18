import type { BufferGeometry } from 'three';
import type { MaterialName } from '../render/materials';
import type { Collider } from '../sim/types';

/** Giro em quartos de volta (90°), anti-horário visto de cima. */
export type Turn = 0 | 1 | 2 | 3;

export interface Placement {
  /** Centro da base: [x, y, z]. */
  at: readonly [number, number, number];
  turn?: Turn;
  /** Segura outra coisa em cima, então não quebra. Quem marca é src/map/fragile.ts. */
  steady?: boolean;
}

export type Size = readonly [width: number, height: number, depth: number];

export interface Part {
  geometry: BufferGeometry;
  material: MaterialName;
  /** Aparece, mas não segura tiro nem olhar: cortina, rede, folha de palmeira. */
  soft?: boolean;
}

/**
 * Um tipo de peça do mapa. As duas funções trabalham em espaço local:
 * origem no centro da base, "frente" apontando para o norte (-z).
 */
export interface PieceKind<P> {
  colliders(piece: P): Collider[];
  build(piece: P): Part[];
}
