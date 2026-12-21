import { PLAYER } from '../sim/config';
import type { World } from '../sim/types';
import { canSee } from '../sight';

interface Point {
  x: number;
  y: number;
  z: number;
}

export interface LockTarget extends Point {
  id: number;
  crouched: boolean;
  dead: boolean;
}

export interface LockLook {
  yaw: number;
  pitch: number;
}

const ACQUIRE_COSINE = Math.cos((42 * Math.PI) / 180);

/** Mantém o alvo atual enquanto estiver vivo, perto e visível; senão procura outro perto da mira. */
export function selectTarget(
  world: World,
  eye: Point,
  forward: Point,
  enemies: readonly LockTarget[],
  currentId: number | null,
  reach: number,
): LockTarget | null {
  let best: LockTarget | null = null;
  let bestDot = ACQUIRE_COSINE;
  let bestDistance = Infinity;

  for (const enemy of enemies) {
    if (enemy.dead) continue;
    const middle = (enemy.crouched ? PLAYER.crouchHeight : PLAYER.height) / 2;
    const x = enemy.x - eye.x;
    const y = enemy.y + middle - eye.y;
    const z = enemy.z - eye.z;
    const distance = Math.hypot(x, y, z);
    if (distance > reach || distance === 0) continue;

    const direction = { x: x / distance, y: y / distance, z: z / distance };
    if (!canSee(world, eye, direction, enemy)) continue;
    if (enemy.id === currentId) return enemy;

    const dot = direction.x * forward.x + direction.y * forward.y + direction.z * forward.z;
    if (dot < ACQUIRE_COSINE || dot < bestDot || (dot === bestDot && distance >= bestDistance)) continue;
    best = enemy;
    bestDot = dot;
    bestDistance = distance;
  }

  return best;
}

export function lookAtTarget(eye: Point, target: LockTarget): LockLook {
  const middle = (target.crouched ? PLAYER.crouchHeight : PLAYER.height) / 2;
  const x = target.x - eye.x;
  const y = target.y + middle - eye.y;
  const z = target.z - eye.z;
  return { yaw: Math.atan2(-x, -z), pitch: Math.atan2(y, Math.hypot(x, z)) };
}
