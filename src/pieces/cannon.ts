import { kitColliders, kitGeometry } from './kit';
import type { PieceKind, Placement } from './types';

/** Canhão de muralha, apontado pro norte. */
export interface Cannon extends Placement {
  kind: 'cannon';
}

export const cannon: PieceKind<Cannon> = {
  colliders: () => kitColliders('canhao'),
  build: () => [{ geometry: kitGeometry('canhao'), material: 'palette' }],
};
