import type { Point } from '../combat/blast';
import { PLAYER } from '../sim/config';
import { eyeOf } from '../sim/combat';
import { traceWorld } from '../sim/hitscan';
import { heightOf } from '../sim/player';
import type { PlayerState, World } from '../sim/types';
import { turnTo } from './aim';
import { BOTS } from './config';

const CHEST = 0.62;
const HEAD_TOP = 0.2;

export const headOf = (body: PlayerState): Point => ({ x: body.x, y: body.y + heightOf(body) - HEAD_TOP, z: body.z });
export const chestOf = (body: PlayerState): Point => ({ x: body.x, y: body.y + heightOf(body) * CHEST, z: body.z });
export const eyesOf = (body: PlayerState): Point => ({ x: body.x, y: eyeOf(body), z: body.z });
export const flatGap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export const yawTo = (from: Point, to: Point) => Math.atan2(from.x - to.x, from.z - to.z);
export const pitchTo = (from: Point, to: Point) => Math.atan2(to.y - from.y, flatGap(from, to));

/** Nuvem de gelo seco no caminho? */
function throughSmoke(from: Point, to: Point, clouds: readonly Point[]): boolean {
  const way = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
  const length = way.x ** 2 + way.y ** 2 + way.z ** 2 || 1;
  return clouds.some((cloud) => {
    const middle = { x: cloud.x, y: cloud.y + 1.1, z: cloud.z };
    const along = ((middle.x - from.x) * way.x + (middle.y - from.y) * way.y + (middle.z - from.z) * way.z) / length;
    const t = Math.max(0, Math.min(1, along));
    return Math.hypot(from.x + way.x * t - middle.x, from.y + way.y * t - middle.y, from.z + way.z * t - middle.z) < BOTS.smokeRadius;
  });
}

/** Linha livre entre dois pontos, sem parede nem fumaça. */
export function isClear(world: World, from: Point, to: Point, clouds: readonly Point[] = []): boolean {
  const way = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
  const length = Math.hypot(way.x, way.y, way.z);
  if (length < 0.1) return true;
  const ray = { ...from, dx: way.x / length, dy: way.y / length, dz: way.z / length };
  return traceWorld(world, ray, length, { sight: true }) >= length - 0.05 && !throughSmoke(from, to, clouds);
}

/** Pra que lado a pessoa aparece: cabeça, peito ou nada. */
export function spot(world: World, body: PlayerState, yaw: number, target: PlayerState, sight: number, clouds: readonly Point[]): 'head' | 'chest' | null {
  const eyes = eyesOf(body);
  const gap = flatGap(eyes, target);
  if (gap > sight) return null;
  if (gap > BOTS.feel && Math.abs(turnTo(yaw, yawTo(eyes, target))) > BOTS.fov) return null;
  if (isClear(world, eyes, chestOf(target), clouds)) return 'chest';
  return isClear(world, eyes, headOf(target), clouds) ? 'head' : null;
}

/** Alguém em pé neste ponto fica escondido de quem olha dali? */
export function isHidden(world: World, spotAt: Point, from: Point): boolean {
  const at = (height: number) => ({ x: spotAt.x, y: spotAt.y + height, z: spotAt.z });
  return !isClear(world, from, at(PLAYER.height - HEAD_TOP)) && !isClear(world, from, at(PLAYER.height * 0.5));
}
