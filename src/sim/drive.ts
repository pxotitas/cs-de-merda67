import { findFloor, isFree, topAt } from './collision';
import { liftOf, nearestCar } from './cars';
import { PLAYER } from './config';
import { CAR_HANDLING, DRIVE, KART_HANDLING, KART_RULES, WHEEL, type Handling } from './driveConfig';
import type { TrackPlace } from './track';
import type { Collider, PlayerInput, PlayerState, World } from './types';

export const ON_FOOT = -1;
/** No modo kart ninguém anda a pé, e o kart não está na lista de carros do mapa. */
export const KART = 30;

export const isRiding = (p: { ride: number }) => p.ride !== ON_FOOT;
export const inKart = (p: { ride: number }) => p.ride === KART;

const approach = (value: number, target: number, step: number) => (value < target ? Math.min(target, value + step) : Math.max(target, value - step));
const shortest = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));
const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

function board(p: PlayerState, index: number, world: World): void {
  const car = world.cars![index];
  Object.assign(p, { ride: index, heading: car.yaw, wheel: 0, x: car.x, y: car.y + liftOf(car), z: car.z, vx: 0, vy: 0, vz: 0, crouched: true, grounded: true });
}

/** Desce do lado que tiver espaço. Sem nenhum, sobe no teto. */
export function leaveCar(p: PlayerState, world: World): void {
  const car = world.cars?.[p.ride];
  const base = p.y - liftOf(car);
  const { heading, x, z } = p;
  Object.assign(p, { ride: ON_FOOT, crouched: false, vx: 0, vy: 0, vz: 0, grounded: false, wheel: 0, drift: 0, boost: 0, spin: 0 });
  const bodies = [...world.solid, ...world.surf, ...(world.parked ?? [])];
  for (const [turn, away] of [[Math.PI / 2, 1.6], [-Math.PI / 2, 1.6], [Math.PI, 2.9], [0, 2.9]]) {
    const [tx, tz] = [x - Math.sin(heading + turn) * away, z - Math.cos(heading + turn) * away];
    const floor = findFloor(bodies, tx, tz, base + PLAYER.stepHeight, base - 1);
    if (floor === null || !isFree(bodies, tx, floor, tz, PLAYER.height)) continue;
    Object.assign(p, { x: tx, y: floor, z: tz, grounded: true });
    return;
  }
  p.y = base + (car?.height ?? 1) + 0.05;
}

/** Empurra pra fora do que os círculos da frente e de trás encostaram, e tira a velocidade que ia pra dentro. */
function hitWalls(p: PlayerState, base: number, walls: readonly Collider[]): void {
  for (const along of [DRIVE.axle, -DRIVE.axle]) {
    for (const wall of walls) {
      const cx = p.x - Math.sin(p.heading) * along;
      const cz = p.z - Math.cos(p.heading) * along;
      if (wall.minY > base + 1.2) continue;
      const px = Math.max(wall.minX, Math.min(cx, wall.maxX));
      const pz = Math.max(wall.minZ, Math.min(cz, wall.maxZ));
      if (topAt(wall, px, pz) < base + DRIVE.step) continue;
      let [nx, nz] = [cx - px, cz - pz];
      let deep = DRIVE.radius - Math.hypot(nx, nz);
      if (deep <= 0) continue;
      const size = Math.hypot(nx, nz);
      if (size > 1e-6) [nx, nz] = [nx / size, nz / size];
      else {
        const ways = [[-1, 0, cx - wall.minX], [1, 0, wall.maxX - cx], [0, -1, cz - wall.minZ], [0, 1, wall.maxZ - cz]];
        const [sx, sz, gap] = ways.reduce((best, way) => (way[2] < best[2] ? way : best));
        [nx, nz, deep] = [sx, sz, gap + DRIVE.radius];
      }
      p.x += nx * deep;
      p.z += nz * deep;
      const into = p.vx * nx + p.vz * nz;
      if (into >= 0) continue;
      p.vx -= nx * into * (1 + DRIVE.bounce);
      p.vz -= nz * into * (1 + DRIVE.bounce);
    }
  }
}

interface Motion extends Handling {
  /** Giro pedido, de -1 a 1 vezes turn. */
  steer: number;
  throttle: number;
  sliding: boolean;
  handbrake: boolean;
}

/** O volante persegue a tecla em vez de pular pra ela, que é o que deixa a curva macia. */
function turnWheel(p: PlayerState, wanted: number, dt: number): number {
  const easing = Math.abs(wanted) > Math.abs(p.wheel) ? WHEEL.turn : WHEEL.back;
  p.wheel = wanted + (p.wheel - wanted) * Math.exp(-easing * dt);
  if (Math.abs(p.wheel - wanted) < 0.004) p.wheel = wanted;
  return p.wheel;
}

/** Volante, motor e escorregada. Devolve a velocidade pra frente. */
function roll(p: PlayerState, motion: Motion, dt: number): number {
  const before = -p.vx * Math.sin(p.heading) - p.vz * Math.cos(p.heading);
  const bite = clamp(before / motion.fullTurnAt, 1);
  p.heading -= motion.steer * motion.turn * bite * dt;
  const [fx, fz] = [-Math.sin(p.heading), -Math.cos(p.heading)];
  let ahead = p.vx * fx + p.vz * fz;
  let aside = -p.vx * fz + p.vz * fx;
  if (p.grounded) {
    const { throttle, top, reverse, accel, brake, coast } = motion;
    if (motion.handbrake) ahead = approach(ahead, 0, brake * 0.55 * dt);
    else if (throttle > 0) ahead = approach(ahead, top, (ahead > top ? coast * 2 : ahead < 0 ? brake : accel * (1.15 - 0.75 * Math.max(0, ahead / top))) * dt);
    else if (throttle < 0) ahead = approach(ahead, -reverse, (ahead > 0 ? brake : accel) * dt);
    else ahead = approach(ahead, 0, coast * dt);
    // O que deixa de ir de lado vira velocidade pra frente, senão toda curva freia.
    const kept = aside * Math.exp(-(motion.sliding ? motion.slide : motion.grip) * dt);
    if (throttle > 0 && ahead > 0) ahead = Math.sqrt(ahead * ahead + (aside * aside - kept * kept) * 0.9);
    aside = kept;
  }
  p.vx = fx * ahead - fz * aside;
  p.vz = fz * ahead + fx * aside;
  return ahead;
}

function fall(p: PlayerState, base: number, floor: number | null, dt: number): number {
  const follows = p.grounded && p.vy <= 0 ? DRIVE.step : 0;
  if (floor !== null && p.vy <= 0 && base + p.vy * dt <= floor + follows) {
    p.vy = 0;
    p.grounded = true;
    return floor;
  }
  p.grounded = false;
  p.vy = Math.max(-40, p.vy - DRIVE.gravity * dt);
  return base + p.vy * dt;
}

function driveCar(p: PlayerState, input: PlayerInput, world: World, dt: number): void {
  const lift = liftOf(world.cars?.[p.ride]);
  const base = p.y - lift;
  roll(p, { ...CAR_HANDLING, steer: turnWheel(p, input.right, dt), throttle: input.forward, sliding: input.jump, handbrake: input.jump }, dt);
  p.x += p.vx * dt;
  p.z += p.vz * dt;
  const reach = DRIVE.nearby;
  // O que quebra não segura carro: o host quebra na hora em que ele encosta.
  const near = [...world.solid, ...world.surf, ...(world.parked ?? [])].filter(
    (c) => !c.fragile && c.car !== p.ride && c.minX < p.x + reach && c.maxX > p.x - reach && c.minZ < p.z + reach && c.maxZ > p.z - reach && c.maxY > base - 3 && c.minY < base + 3,
  );
  hitWalls(p, base, near);
  p.y = fall(p, base, findFloor(near, p.x, p.z, base + DRIVE.step, base - 3), dt) + lift;
}

/** Largou a derrapagem: quanto mais segurou, mais turbo. */
function releaseDrift(p: PlayerState): void {
  const held = Math.abs(p.drift);
  p.drift = 0;
  const charge = KART_RULES.charges.find(([ticks]) => held >= ticks);
  if (charge) p.boost = Math.max(p.boost, charge[1]);
}

function steerKart(p: PlayerState, input: PlayerInput, speed: number): number {
  const drifting = input.jump && p.grounded && speed > KART_RULES.driftFrom;
  if (p.drift !== 0 && !drifting) releaseDrift(p);
  else if (p.drift !== 0) p.drift += Math.sign(p.drift);
  else if (drifting && input.right !== 0) p.drift = Math.sign(input.right);
  return p.drift === 0 ? input.right : Math.sign(p.drift) * KART_RULES.driftTurn + input.right * KART_RULES.driftSteer;
}

/** Faixa de turbo e rampa. */
function touchTrack(p: PlayerState, { along, side }: TrackPlace, speed: number, world: World): void {
  const track = world.track!;
  const { pads = [], jumps = [], width } = track.plan;
  const [padLong, padWide] = KART_RULES.padHalf;
  for (const [at, lane] of pads) {
    if (Math.abs(track.gap(at * track.length, along)) < padLong && Math.abs(side - lane * (width / 2 - padWide)) < padWide) p.boost = Math.max(p.boost, KART_RULES.padBoost);
  }
  for (const at of jumps) {
    if (speed > KART_RULES.driftFrom && Math.abs(track.gap(at * track.length, along)) < KART_RULES.jumpHalf) Object.assign(p, { vy: KART_RULES.jumpSpeed, grounded: false });
  }
}

/** Caiu da pista: volta pro meio dela, parado e tonto. */
function rescue(p: PlayerState, along: number, world: World): void {
  const { x, y, z, dx, dz } = world.track!.at(along);
  Object.assign(p, { x, y: y + 1.5 + DRIVE.kartSeat, z, vx: 0, vy: 0, vz: 0, heading: Math.atan2(-dx, -dz), wheel: 0, drift: 0, boost: 0, spin: KART_RULES.fallPenalty, grounded: false });
}

function driveKart(p: PlayerState, input: PlayerInput, world: World, dt: number): void {
  const track = world.track!;
  const { width, shoulder, walled } = track.plan;
  const lift = DRIVE.kartSeat;
  const speed = Math.hypot(p.vx, p.vz);
  const before = track.locate(p.x, p.y - lift, p.z);
  const rough = p.grounded && Math.abs(before.side) > width / 2 && p.star === 0 && p.boost === 0;
  const pushed = p.boost > 0 ? KART_RULES.boostSpeed : p.star > 0 ? KART_RULES.starSpeed : 1;
  const dizzy = p.spin > 0;
  if (dizzy) p.drift = 0;
  const share = Math.min(1, speed / KART_HANDLING.top);
  const steer = turnWheel(p, dizzy ? 0 : steerKart(p, input, speed), dt);
  const ahead = roll(p, {
    ...KART_HANDLING,
    steer,
    turn: KART_HANDLING.turn * (p.drift === 0 ? 1 - (1 - KART_RULES.fastTurn) * share : 1),
    grip: KART_HANDLING.grip * (1 - (1 - KART_RULES.looseGrip) * Math.min(1, Math.abs(steer)) * share),
    throttle: dizzy ? 0 : p.boost > 0 ? 1 : input.forward,
    top: KART_HANDLING.top * pushed * (rough ? KART_RULES.roughTop : 1),
    accel: p.boost > 0 ? KART_RULES.boostAccel : KART_HANDLING.accel,
    coast: dizzy ? KART_RULES.spinBrake : rough ? KART_RULES.roughBrake : KART_HANDLING.coast,
    sliding: p.drift !== 0,
    handbrake: false,
  }, dt);
  for (const timer of ['boost', 'star', 'spin'] as const) if (p[timer] > 0) p[timer]--;
  p.x += p.vx * dt;
  p.z += p.vz * dt;

  const base = p.y - lift;
  const place = track.locate(p.x, base, p.z);
  const limit = width / 2 + shoulder;
  const over = Math.abs(place.side) - (limit - DRIVE.kartRadius);
  if (walled && over > 0) {
    // O lado direito da pista é (-dz, dx).
    const out = Math.sign(place.side);
    const [nx, nz] = [place.dz * out, -place.dx * out];
    p.x += nx * over;
    p.z += nz * over;
    const into = p.vx * nx + p.vz * nz;
    if (into < 0) {
      p.vx -= nx * into * (1 + KART_RULES.bounce);
      p.vz -= nz * into * (1 + KART_RULES.bounce);
      const scrape = Math.max(0, 1 - (-into / KART_HANDLING.top) * KART_RULES.wallSlow);
      p.vx *= scrape;
      p.vz *= scrape;
    }
    if (input.forward > 0) {
      const way = Math.sign(-Math.sin(p.heading) * place.dx - Math.cos(p.heading) * place.dz) || 1;
      p.heading += shortest(Math.atan2(-place.dx * way, -place.dz * way) - p.heading) * (1 - Math.exp(-KART_RULES.wallTurn * dt));
    }
  }
  const held = walled || Math.abs(place.side) <= limit;
  p.y = fall(p, base, held && base > place.y - 1.5 ? place.y : null, dt) + lift;
  if (p.grounded) touchTrack(p, place, ahead, world);
  if (p.y < place.y - KART_RULES.fallDepth) rescue(p, place.along, world);
}

/** Entrar, dirigir e sair. Devolve true quando o tick foi gasto com isso. */
export function stepRide(p: PlayerState, input: PlayerInput, world: World, dt: number): boolean {
  const pressed = input.use && !p.usedLast;
  if (!isRiding(p)) {
    if (!pressed || !p.grounded || p.sitting >= 0) return false;
    const found = nearestCar(world, p);
    if (found < 0) return false;
    p.usedLast = true;
    board(p, found, world);
    return true;
  }
  p.usedLast = input.use;
  if (inKart(p)) {
    if (!world.held) driveKart(p, input, world, dt);
    return true;
  }
  if (pressed) leaveCar(p, world);
  else driveCar(p, input, world, dt);
  return true;
}
