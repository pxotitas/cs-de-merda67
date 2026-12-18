import { Vector3, type PerspectiveCamera } from 'three';
import { traceWorld } from '../sim/hitscan';
import type { World } from '../sim/types';

export const VIEWPOINTS = ['primeira', 'terceira', 'segunda'] as const;
export type Viewpoint = (typeof VIEWPOINTS)[number];

const DISTANCE: Record<Viewpoint, number> = { primeira: 0, terceira: 2.8, segunda: 2.3 };
const RISE = 0.05;
/** Desce da altura dos olhos até a do peito. */
const DROP = 0.32;
/** Folga da parede, pra câmera não mostrar o lado de dentro dela. */
const MARGIN = 0.22;

/** Tira a câmera dos olhos: terceira pessoa fica nas costas, segunda fica na frente olhando pra cara. */
export function placeCamera(camera: PerspectiveCamera, viewpoint: Viewpoint, world: World): void {
  if (viewpoint === 'primeira') return;
  const eye = camera.position.clone();
  camera.updateMatrixWorld();
  const way = camera.getWorldDirection(new Vector3());
  if (viewpoint === 'terceira') way.negate();
  way.y += RISE;
  way.normalize();
  eye.y -= DROP;
  camera.position.y = eye.y;
  const ray = { x: eye.x, y: eye.y, z: eye.z, dx: way.x, dy: way.y, dz: way.z };
  const wanted = DISTANCE[viewpoint];
  const room = Math.max(0, traceWorld(world, ray, wanted + MARGIN) - MARGIN);
  camera.position.addScaledVector(way, Math.min(wanted, room));
  if (viewpoint === 'segunda') camera.rotation.set(-camera.rotation.x, camera.rotation.y + Math.PI, -camera.rotation.z);
}
