import { findCeiling, findFloor, isFree, moveHorizontal } from './collision';
import { MOVE, PLAYER } from './config';
import { isSurfing, resolveSurf, slideOnSurf } from './surf';
import type { PlayerInput, PlayerState, World } from './types';
import { nearby } from './world';

const CROUCH_DROP = PLAYER.height - PLAYER.crouchHeight;

export function createPlayer(x: number, y: number, z: number): PlayerState {
  return { x, y, z, vx: 0, vy: 0, vz: 0, grounded: false, crouched: false };
}

export function heightOf(player: PlayerState): number {
  return player.crouched ? PLAYER.crouchHeight : PLAYER.height;
}

/** No ar, agachar encolhe as pernas: é o pulo agachado, que alcança caixas mais altas. */
function updateCrouch(p: PlayerState, wants: boolean, { solid, surf }: World): void {
  if (wants === p.crouched) return;
  if (wants) {
    p.crouched = true;
    if (!p.grounded) p.y += CROUCH_DROP;
    return;
  }
  const standAt = p.grounded ? [p.y] : [p.y - CROUCH_DROP, p.y];
  const y = standAt.find((foot) => isFree([...solid, ...surf], p.x, foot, p.z, PLAYER.height));
  if (y === undefined) return;
  p.y = y;
  p.crouched = false;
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
  limit: number,
  gain: number,
): void {
  const missing = limit - (p.vx * dirX + p.vz * dirZ);
  if (missing <= 0) return;
  const added = Math.min(missing, gain);
  p.vx += dirX * added;
  p.vz += dirZ * added;
}

function limitSpeed(p: PlayerState): void {
  const speed = Math.hypot(p.vx, p.vz);
  if (speed > MOVE.maxSpeed) {
    p.vx *= MOVE.maxSpeed / speed;
    p.vz *= MOVE.maxSpeed / speed;
  }
  p.vy = Math.max(p.vy, -MOVE.maxFall);
}

function moveVertical(p: PlayerState, { solid }: World, height: number, wasGrounded: boolean, dt: number): void {
  if (p.vy > 0) {
    const nextTop = p.y + height + p.vy * dt;
    const ceiling = findCeiling(solid, p.x, p.z, p.y + height, nextTop);
    p.y = (ceiling ?? nextTop) - height;
    if (ceiling !== null) p.vy = 0;
    return;
  }
  const drop = wasGrounded ? PLAYER.stepHeight : -p.vy * dt;
  const floor = findFloor(solid, p.x, p.z, p.y, p.y - drop);
  if (floor !== null) {
    p.y = floor;
    p.vy = 0;
    p.grounded = true;
  } else {
    p.grounded = false;
    if (!wasGrounded) p.y += p.vy * dt;
  }
}

/**
 * Avança um jogador em um tick. Função pura em relação ao navegador:
 * o host e os clientes precisam rodar exatamente este mesmo código.
 */
export function stepPlayer(p: PlayerState, input: PlayerInput, world: World, dt: number): void {
  const near = nearby(world, p);
  updateCrouch(p, input.crouch, near);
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

  // Pular antes do atrito: segurar espaço mantém a velocidade de um pulo pro outro (bhop).
  if (p.grounded && input.jump) {
    p.vy = MOVE.jumpSpeed;
    p.grounded = false;
  }

  if (p.grounded) {
    applyFriction(p, dt);
    const speed = p.crouched ? MOVE.crouchSpeed : input.walk ? MOVE.walkSpeed : MOVE.runSpeed;
    if (length > 0) accelerate(p, dirX, dirZ, speed, MOVE.groundAccel * speed * dt);
  } else {
    if (length > 0) {
      const accel = isSurfing(near.surf, p) ? MOVE.surfAccel : MOVE.airAccel;
      accelerate(p, dirX, dirZ, MOVE.airWishSpeed, accel * MOVE.runSpeed * dt);
    }
    p.vy -= MOVE.gravity * dt;
    slideOnSurf(near.surf, p);
  }
  limitSpeed(p);

  const from = { x: p.x, y: p.y, z: p.z };
  const wasGrounded = p.grounded;
  if (!moveHorizontal(near.solid, p, 'x', p.vx * dt, height, wasGrounded)) p.vx = 0;
  if (!moveHorizontal(near.solid, p, 'z', p.vz * dt, height, wasGrounded)) p.vz = 0;
  moveVertical(p, near, height, wasGrounded, dt);
  resolveSurf(near.surf, p, from, height);
}
