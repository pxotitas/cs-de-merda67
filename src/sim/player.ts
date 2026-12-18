import { findCeiling, findFloor, isFree, moveHorizontal } from './collision';
import { MOVE, PLAYER } from './config';
import type { Collider, PlayerInput, PlayerState } from './types';

export function createPlayer(x: number, y: number, z: number): PlayerState {
  return { x, y, z, vx: 0, vy: 0, vz: 0, grounded: false, crouched: false };
}

export function heightOf(player: PlayerState): number {
  return player.crouched ? PLAYER.crouchHeight : PLAYER.height;
}

function applyFriction(p: PlayerState, dt: number): void {
  const speed = Math.hypot(p.vx, p.vz);
  if (speed < 0.01) {
    p.vx = 0;
    p.vz = 0;
    return;
  }
  const drop = Math.max(speed, MOVE.stopSpeed) * MOVE.friction * dt;
  const scale = Math.max(0, speed - drop) / speed;
  p.vx *= scale;
  p.vz *= scale;
}

function accelerate(
  p: PlayerState,
  dirX: number,
  dirZ: number,
  wishSpeed: number,
  accel: number,
  dt: number,
): void {
  const missing = wishSpeed - (p.vx * dirX + p.vz * dirZ);
  if (missing <= 0) return;
  const gain = Math.min(missing, accel * wishSpeed * dt);
  p.vx += dirX * gain;
  p.vz += dirZ * gain;
}

/**
 * Avança um jogador em um tick. Função pura em relação ao navegador:
 * o host e os clientes precisam rodar exatamente este mesmo código.
 */
export function stepPlayer(
  p: PlayerState,
  input: PlayerInput,
  world: readonly Collider[],
  dt: number,
): void {
  if (input.crouch) p.crouched = true;
  else if (p.crouched && isFree(world, p.x, p.y, p.z, PLAYER.height)) p.crouched = false;
  const height = heightOf(p);

  const sin = Math.sin(input.yaw);
  const cos = Math.cos(input.yaw);
  let dirX = input.right * cos - input.forward * sin;
  let dirZ = -input.right * sin - input.forward * cos;
  const length = Math.hypot(dirX, dirZ);
  if (length > 0) {
    dirX /= length;
    dirZ /= length;
  }

  const jumping = p.grounded && input.jump;
  if (jumping) {
    p.vy = MOVE.jumpSpeed;
    p.grounded = false;
  }

  if (p.grounded) {
    applyFriction(p, dt);
    const speed = p.crouched ? MOVE.crouchSpeed : input.walk ? MOVE.walkSpeed : MOVE.runSpeed;
    if (length > 0) accelerate(p, dirX, dirZ, speed, MOVE.groundAccel, dt);
  } else {
    if (length > 0) accelerate(p, dirX, dirZ, MOVE.airWishSpeed, MOVE.airAccel, dt);
    p.vy -= MOVE.gravity * dt;
  }

  const wasGrounded = p.grounded;
  if (!moveHorizontal(world, p, 'x', p.vx * dt, height, wasGrounded)) p.vx = 0;
  if (!moveHorizontal(world, p, 'z', p.vz * dt, height, wasGrounded)) p.vz = 0;

  if (p.vy > 0) {
    const nextTop = p.y + height + p.vy * dt;
    const ceiling = findCeiling(world, p.x, p.z, p.y + height, nextTop);
    p.y = (ceiling ?? nextTop) - height;
    if (ceiling !== null) p.vy = 0;
    return;
  }

  const drop = wasGrounded ? PLAYER.stepHeight : -p.vy * dt;
  const floor = findFloor(world, p.x, p.z, p.y, p.y - drop);
  if (floor !== null) {
    p.y = floor;
    p.vy = 0;
    p.grounded = true;
  } else {
    p.grounded = false;
    if (!wasGrounded) p.y += p.vy * dt;
  }
}
