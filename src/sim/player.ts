import { findCeiling, findFloor, isFree, moveHorizontal } from './collision';
import { COMBAT, MOVE, PLAYER, SPRINT } from './config';
import { isRiding, ON_FOOT, stepRide } from './drive';
import { stepSitting } from './sit';
import { isSurfing, resolveSurf, slideOnSurf } from './surf';
import type { PlayerInput, PlayerState, World } from './types';
import { nearby } from './world';

const CROUCH_DROP = PLAYER.height - PLAYER.crouchHeight;

export function createPlayer(x: number, y: number, z: number): PlayerState {
  return { x, y, z, vx: 0, vy: 0, vz: 0, grounded: false, crouched: false, groundTicks: 0, stamina: 1, winded: false, sitting: -1, usedLast: false, ride: ON_FOOT, seat: 0, out: 0, heading: 0, wheel: 0, drift: 0, boost: 0, star: 0, spin: 0 };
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

function setSpeed(p: PlayerState, speed: number): void {
  const current = Math.hypot(p.vx, p.vz);
  if (current === 0) return;
  p.vx *= speed / current;
  p.vz *= speed / current;
}

/**
 * Controle no ar em duas partes: o empurrão curto do CS, que faz ganhar velocidade
 * virando o mouse, e uma correção que só recupera velocidade perdida e faz curva.
 */
function moveInAir(p: PlayerState, dirX: number, dirZ: number, dt: number): void {
  accelerate(p, dirX, dirZ, MOVE.airWishSpeed, MOVE.airAccel * MOVE.runSpeed * dt);
  const allowed = Math.max(Math.hypot(p.vx, p.vz), MOVE.runSpeed);
  accelerate(p, dirX, dirZ, allowed, MOVE.airControl * MOVE.runSpeed * dt);
  if (Math.hypot(p.vx, p.vz) > allowed) setSpeed(p, allowed);
}

function jump(p: PlayerState, dirX: number, dirZ: number): void {
  p.vy = MOVE.jumpSpeed;
  p.grounded = false;
  const speed = Math.hypot(p.vx, p.vz);
  const forward = p.vx * dirX + p.vz * dirZ;
  if (p.groundTicks <= MOVE.hopWindow && forward > speed * 0.5 && speed < MOVE.hopMaxSpeed) {
    setSpeed(p, Math.min(MOVE.hopMaxSpeed, speed + MOVE.hopGain));
  }
}

/** Gasta ou recupera o fôlego. Devolve se está correndo neste tick. */
function updateStamina(p: PlayerState, input: PlayerInput, dt: number): boolean {
  if (p.winded && p.stamina >= SPRINT.recovered) p.winded = false;
  const moving = Math.hypot(p.vx, p.vz) > 1;
  const sprinting = input.sprint && input.forward > 0 && !input.fire && !input.alt && !input.walk && !p.crouched && !p.winded;
  if (sprinting && moving) {
    p.stamina = Math.max(0, p.stamina - dt / SPRINT.drainTime);
    if (p.stamina === 0) p.winded = true;
  } else {
    p.stamina = Math.min(1, p.stamina + dt / (moving ? SPRINT.refillTimeMoving : SPRINT.refillTime));
  }
  return sprinting;
}

/** Anda num eixo. Se bater só de raspão numa quina, escorrega pro lado e segue. */
function moveAxis(
  p: PlayerState,
  { solid }: World,
  axis: 'x' | 'z',
  height: number,
  grounded: boolean,
  dt: number,
): void {
  const velocity = axis === 'x' ? 'vx' : 'vz';
  const delta = p[velocity] * dt;
  if (moveHorizontal(solid, p, axis, delta, height, grounded)) return;
  const side = axis === 'x' ? 'z' : 'x';
  for (const sign of [1, -1]) {
    const probe = { x: p.x, y: p.y, z: p.z };
    probe[side] += sign * PLAYER.cornerSlip;
    if (!isFree(solid, probe.x, probe.y, probe.z, height)) continue;
    probe[axis] += delta;
    if (!isFree(solid, probe.x, probe.y, probe.z, height)) continue;
    moveHorizontal(solid, p, side, sign * Math.min(Math.abs(delta), PLAYER.cornerSlip), height, grounded);
    return;
  }
  p[velocity] = 0;
}

function limitSpeed(p: PlayerState): void {
  if (Math.hypot(p.vx, p.vz) > MOVE.maxSpeed) setSpeed(p, MOVE.maxSpeed);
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
 * carry: quanto a arma na mão deixa andar.
 */
export function stepPlayer(p: PlayerState, input: PlayerInput, world: World, dt: number, carry = 1): void {
  const rushing = p.boost > 0 && !isRiding(p);
  if (rushing) p.boost--;
  if (stepRide(p, input, world, dt) || stepSitting(p, input, world)) return;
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
  if (p.grounded && input.jump) jump(p, dirX, dirZ);
  const sprinting = updateStamina(p, input, dt);

  if (p.grounded) {
    applyFriction(p, dt);
    const pace = p.crouched ? MOVE.crouchSpeed : input.walk ? MOVE.walkSpeed : sprinting ? SPRINT.speed : MOVE.runSpeed;
    const speed = pace * carry * (rushing ? COMBAT.rushSpeed : 1);
    if (length > 0) accelerate(p, dirX, dirZ, speed, MOVE.groundAccel * speed * dt);
  } else {
    if (length > 0) {
      if (isSurfing(near.surf, p)) accelerate(p, dirX, dirZ, MOVE.airWishSpeed, MOVE.surfAccel * MOVE.runSpeed * dt);
      else moveInAir(p, dirX, dirZ, dt);
    }
    p.vy -= MOVE.gravity * dt;
    slideOnSurf(near.surf, p);
  }
  limitSpeed(p);

  const from = { x: p.x, y: p.y, z: p.z };
  const wasGrounded = p.grounded;
  moveAxis(p, near, 'x', height, wasGrounded, dt);
  moveAxis(p, near, 'z', height, wasGrounded, dt);
  moveVertical(p, near, height, wasGrounded, dt);
  resolveSurf(near, p, from, height);
  p.groundTicks = p.grounded ? p.groundTicks + 1 : 0;
}
