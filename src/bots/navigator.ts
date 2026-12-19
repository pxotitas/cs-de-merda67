import { createFindNearestPolyResult, DEFAULT_QUERY_FILTER, findNearestPoly, findPath, type Vec3 } from 'navcat';
import type { Point } from '../combat/blast';
import type { NavData } from './navmesh';

const SNAP: Vec3 = [1.5, 2.5, 1.5];
const FOOT: Vec3 = [0.15, 0.8, 0.15];
const toPoint = ([x, y, z]: Vec3): Point => ({ x, y, z });

/** Caminhos pelo mapa. Quem faz a conta é o navcat. */
export class Navigator {
  readonly spots: readonly Point[];

  constructor(private readonly data: NavData) {
    this.spots = data.spots.map(toPoint);
  }

  /** As quinas do caminho até lá, ou vazio se não dá. */
  route(from: Point, to: Point): Point[] {
    const found = findPath(this.data.mesh, [from.x, from.y, from.z], [to.x, to.y, to.z], SNAP, DEFAULT_QUERY_FILTER);
    return found.success ? found.path.slice(1).map(({ position }) => toPoint(position)) : [];
  }

  /** Tem chão firme aqui? Segura quem anda de lado sem olhar. */
  stands({ x, y, z }: Point): boolean {
    const found = findNearestPoly(createFindNearestPolyResult(), this.data.mesh, [x, y, z], FOOT, DEFAULT_QUERY_FILTER);
    return found.success && Math.hypot(found.position[0] - x, found.position[2] - z) < FOOT[0];
  }
}
