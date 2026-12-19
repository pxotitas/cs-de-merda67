import { stepCar } from './carRide';
import { DRIVE, KART_HANDLING, KART_RULES } from './driveConfig';
import type { TrackPlace } from './track';
import type { PlayerInput, PlayerState, World } from './types';
import { fall, roll, turnWheel } from './wheels';

export const ON_FOOT = -1;
/** No modo kart ninguém anda a pé, e o kart não está na lista de carros do mapa. */
export const KART = 30;

export const isRiding = (p: { ride: number }) => p.ride !== ON_FOOT;
export const inKart = (p: { ride: number }) => p.ride === KART;
/** Num carro do mapa, dirigindo ou de carona. */
export const inCar = (p: { ride: number }) => isRiding(p) && !inKart(p);

const shortest = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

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
  if (!inKart(p)) return stepCar(p, input, world, dt);
  p.usedLast = input.use;
  if (!world.held) driveKart(p, input, world, dt);
  return true;
}
