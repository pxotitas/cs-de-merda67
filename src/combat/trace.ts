import { traceWorld, tracePlayer, type BodyPart, type Ray, type TraceOptions } from '../sim/hitscan';
import type { World } from '../sim/types';
import type { ShotEnd } from './events';

export interface Target {
  id: number;
  x: number;
  y: number;
  z: number;
  height: number;
}

export interface TraceResult {
  end: ShotEnd;
  distance: number;
  hit: { id: number; part: BodyPart } | null;
}

/** Segue um raio até a primeira coisa: corpo, parede ou o alcance da arma. */
export function traceShot(world: World, ray: Ray, range: number, targets: readonly Target[], options?: TraceOptions): TraceResult {
  const wall = traceWorld(world, ray, range, options);
  let distance = wall;
  let hit: TraceResult['hit'] = null;
  for (const target of targets) {
    const found = tracePlayer(ray, target, target.height);
    if (found && found.distance < distance) {
      distance = found.distance;
      hit = { id: target.id, part: found.part };
    }
  }
  const surface = hit ? 'body' : wall < range ? 'wall' : 'air';
  const at = (from: number, direction: number) => from + direction * distance;
  return { end: { x: at(ray.x, ray.dx), y: at(ray.y, ray.dy), z: at(ray.z, ray.dz), surface }, distance, hit };
}
