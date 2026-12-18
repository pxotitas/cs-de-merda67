import { kitColliders, kitGeometry } from './kit';
import type { PieceKind, Placement } from './types';

/** Boneco de neve de cartola. */
export interface Snowman extends Placement {
  kind: 'snowman';
}

export const snowman: PieceKind<Snowman> = {
  colliders: () => kitColliders('boneco-de-neve'),
  build: () => [{ geometry: kitGeometry('boneco-de-neve'), material: 'palette' }],
};
