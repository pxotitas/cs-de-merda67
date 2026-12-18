import type { Color } from '../render/palette';
import { kitColliders, kitGeometry } from './kit';
import type { PieceKind, Placement } from './types';

/** Carro estacionado, com a frente pro norte. */
export interface Car extends Placement {
  kind: 'car';
  model?: 'sedan' | 'taxi' | 'jipe' | 'kombi';
  paint?: Color;
}

export const car: PieceKind<Car> = {
  colliders: ({ model = 'sedan' }) => kitColliders(model),
  build: ({ model = 'sedan', paint }) => [{ geometry: kitGeometry(model, paint), material: 'palette' }],
};
