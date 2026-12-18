import { canSee } from '../sight';
import { PLAYER } from '../sim/config';
import type { World } from '../sim/types';

interface Point {
  x: number;
  y: number;
  z: number;
}

const REACH = 45;
/** Metros entre a linha da mira e o meio do corpo. */
const NEAR = 0.75;
const SLOWED = 0.5;

/**
 * Ajuda de quem joga no dedo: a mira anda mais devagar em cima de um inimigo à vista.
 * Ela nunca vira sozinha, e o tiro continua saindo pra onde a pessoa apontou.
 */
export function aimGrip(world: World, eye: Point, forward: Point, enemies: readonly (Point & { crouched: boolean; dead: boolean })[]): number {
  const on = enemies.some((enemy) => {
    if (enemy.dead) return false;
    const middle = (enemy.crouched ? PLAYER.crouchHeight : PLAYER.height) / 2;
    const to = { x: enemy.x - eye.x, y: enemy.y + middle - eye.y, z: enemy.z - eye.z };
    const ahead = to.x * forward.x + to.y * forward.y + to.z * forward.z;
    if (ahead <= 0 || ahead > REACH) return false;
    const miss = { x: to.x - forward.x * ahead, y: to.y - forward.y * ahead, z: to.z - forward.z * ahead };
    return Math.hypot(miss.x, miss.z) < NEAR && Math.abs(miss.y) < middle + NEAR / 2 && canSee(world, eye, forward, enemy);
  });
  return on ? SLOWED : 1;
}
