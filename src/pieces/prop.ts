import { kitColliders, kitGeometry, type KitModel } from './kit';
import type { PieceKind, Placement } from './types';

/** Enfeite pronto, sem nenhuma opção além do modelo. */
export interface Prop extends Placement {
  kind: 'prop';
  model: KitModel;
  scale?: number;
}

export const prop: PieceKind<Prop> = {
  colliders: ({ model, scale = 1 }) =>
    kitColliders(model).map((c) => ({ minX: c.minX * scale, maxX: c.maxX * scale, minY: c.minY * scale, maxY: c.maxY * scale, minZ: c.minZ * scale, maxZ: c.maxZ * scale })),
  build: ({ model, scale = 1 }) => [{ geometry: kitGeometry(model).scale(scale, scale, scale), material: 'palette' }],
};
