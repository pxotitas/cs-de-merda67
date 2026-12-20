import { Vector3, type PerspectiveCamera } from 'three';
import { traceWorld } from '../sim/hitscan';
import type { World } from '../sim/types';

export const VIEWPOINTS = ['primeira', 'terceira', 'segunda'] as const;
/** volante: atrás do carro, e só ele põe. queda: de longe, vendo o próprio corpo cair. */
export type Viewpoint = (typeof VIEWPOINTS)[number] | 'volante' | 'queda';

/** Pra trás, pra esquerda e pra cima dos olhos. Com a câmera na esquerda o boneco fica na direita e não tapa a mira. */
const OFFSET: Record<Exclude<Viewpoint, 'primeira'>, readonly [back: number, left: number, up: number]> = {
  terceira: [2.7, 0.95, 0.15],
  segunda: [2.3, 0.6, -0.25],
  volante: [5.4, 0, 1.15],
  queda: [3.4, 0, 0.9],
};
/** Mirando, a câmera chega no ombro. */
const AIMING_SCALE = 0.55;
/** Folga da parede, pra câmera não mostrar o lado de dentro dela. */
const MARGIN = 0.22;

/**
 * Tira a câmera dos olhos: terceira pessoa fica nas costas, segunda fica na frente olhando pra cara.
 * Devolve a distância até os olhos, que encolhe com parede por perto.
 */
export function placeCamera(camera: PerspectiveCamera, viewpoint: Viewpoint, world: World, aiming = 0, car = -1): number {
  if (viewpoint === 'primeira') return 0;
  camera.updateMatrixWorld();
  if (viewpoint === 'segunda') {
    camera.rotation.set(-camera.rotation.x, camera.rotation.y + Math.PI, -camera.rotation.z);
    camera.updateMatrixWorld();
  }
  const [back, left, up] = OFFSET[viewpoint];
  const closer = 1 - aiming * (1 - AIMING_SCALE);
  const way = new Vector3(-left * closer, up, back * closer).applyQuaternion(camera.quaternion);
  const wanted = way.length();
  way.normalize();
  const { x, y, z } = camera.position;
  const room = Math.max(0, traceWorld(world, { x, y, z, dx: way.x, dy: way.y, dz: way.z }, wanted + MARGIN, { car, sight: true }) - MARGIN);
  const distance = Math.min(wanted, room);
  camera.position.addScaledVector(way, distance);
  return distance;
}
