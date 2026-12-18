import { kitColliders, kitGeometry } from './kit';
import type { PieceKind, Placement } from './types';

/** Caixão fechado, com a cruz na tampa. */
export interface Coffin extends Placement {
  kind: 'coffin';
}

export const coffin: PieceKind<Coffin> = {
  colliders: () => kitColliders('caixao'),
  build: () => [{ geometry: kitGeometry('caixao'), material: 'palette' }],
};
