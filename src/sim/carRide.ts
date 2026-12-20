import { findFloor, isFree } from './collision';
import { DRIVER_SEAT, LEAN, leanOf, seatPlace, type Place } from './cabin';
import { poppedTires, isBroken, tireSide, TIRES, ZONE } from './carHull';
import { centerOf, nearestCar, type Car } from './cars';
import { PLAYER } from './config';
import { CAR_HANDLING, CAR_WEAR, DRIVE } from './driveConfig';
import type { PlayerInput, PlayerState, World } from './types';
import { fall, hitWalls, roll, turnWheel } from './wheels';

const ON_FOOT = -1;

const sit = (p: PlayerState, car: Car, center: Place) => Object.assign(p, seatPlace(center, p.heading, car.cabin, p.seat, leanOf(p.out)));

function board(p: PlayerState, index: number, seat: number, world: World): void {
  const car = world.cars![index];
  Object.assign(p, { ride: index, seat, out: 0, heading: car.yaw, wheel: 0, vx: 0, vy: 0, vz: 0, crouched: true, grounded: true });
  sit(p, car, car);
}

/** Desce do seu lado do carro, ou do que tiver espaço. Sem nenhum, sobe no teto. */
export function leaveCar(p: PlayerState, world: World): void {
  const car = world.cars?.[p.ride];
  const { x, y, z } = car ? centerOf(p, car) : p;
  const { heading, seat } = p;
  Object.assign(p, { ride: ON_FOOT, seat: 0, out: 0, crouched: false, vx: 0, vy: 0, vz: 0, grounded: false, wheel: 0, drift: 0, boost: 0, spin: 0 });
  const bodies = [...world.solid, ...world.surf, ...(world.parked ?? [])];
  const near = seat % 2 === 0 ? Math.PI / 2 : -Math.PI / 2;
  for (const [turn, away] of [[near, 1.6], [-near, 1.6], [Math.PI, 2.9], [0, 2.9]]) {
    const [tx, tz] = [x - Math.sin(heading + turn) * away, z - Math.cos(heading + turn) * away];
    const floor = findFloor(bodies, tx, tz, y + PLAYER.stepHeight, y - 1);
    if (floor === null || !isFree(bodies, tx, floor, tz, PLAYER.height)) continue;
    Object.assign(p, { x: tx, y: floor, z: tz, grounded: true });
    return;
  }
  Object.assign(p, { x, z, y: y + (car?.height ?? 1) + 0.05 });
}

/** Quanto o carro estragado ainda anda, de 0 a 1, e pra que lado o pneu furado puxa. */
export function wearOf(car: Car): { power: number; pull: number } {
  const flat = poppedTires(car);
  const power = isBroken(car, ZONE.engine) ? 0 : (CAR_WEAR.power[flat] ?? 0);
  let pull = 0;
  for (let tire = 0; tire < TIRES; tire++) if (isBroken(car, tire)) pull += tireSide(tire) * CAR_WEAR.pull;
  return { power, pull };
}

function drive(p: PlayerState, car: Car, center: Place, input: PlayerInput, world: World, dt: number): void {
  const { power, pull } = wearOf(car);
  roll(p, {
    ...CAR_HANDLING,
    top: CAR_HANDLING.top * power,
    reverse: CAR_HANDLING.reverse * power,
    accel: CAR_HANDLING.accel * power,
    coast: CAR_HANDLING.coast + (1 - power) * CAR_WEAR.drag,
    steer: turnWheel(p, input.right, dt) + pull,
    throttle: power > 0 ? input.forward : 0,
    sliding: input.jump,
    handbrake: input.jump,
  }, dt);
  center.x += p.vx * dt;
  center.z += p.vz * dt;
  const base = center.y;
  const reach = DRIVE.nearby;
  // O que quebra não segura carro: o host quebra na hora em que ele encosta.
  const near = [...world.solid, ...world.surf, ...(world.parked ?? [])].filter(
    (c) => !c.fragile && c.car !== p.ride && c.minX < center.x + reach && c.maxX > center.x - reach && c.minZ < center.z + reach && c.maxZ > center.z - reach && c.maxY > base - 3 && c.minY < base + 3,
  );
  hitWalls(p, center, base, near);
  center.y = fall(p, base, findFloor(near, center.x, center.z, base + DRIVE.step, base - 3), dt);
}

/** Atirar ou mirar põe o corpo pra fora, e soltar traz de volta depois de um tempinho. */
function leanOut(p: PlayerState, { fire, alt }: PlayerInput): void {
  if (!fire && !alt) p.out = Math.max(0, p.out - 1);
  else p.out = p.out < LEAN.ticks ? p.out + 1 : LEAN.ticks + LEAN.linger;
}

/** De carona a pessoa só acompanha o carro. Também serve pro host, depois que o motorista andou. */
export function followCar(p: PlayerState, car: Car): void {
  Object.assign(p, { heading: car.yaw, vx: 0, vy: 0, vz: 0, grounded: true });
  sit(p, car, car);
}

export function stepCar(p: PlayerState, input: PlayerInput, world: World, dt: number): boolean {
  const pressed = input.use && !p.usedLast;
  if (p.ride === ON_FOOT) {
    if (!pressed || !p.grounded || p.sitting >= 0) return false;
    const found = nearestCar(world, p);
    if (!found) return false;
    p.usedLast = true;
    board(p, found.car, found.seat, world);
    return true;
  }
  p.usedLast = input.use;
  const car = world.cars?.[p.ride];
  if (pressed || !car) {
    leaveCar(p, world);
    return true;
  }
  const center = centerOf(p, car);
  leanOut(p, input);
  if (p.seat !== DRIVER_SEAT) {
    followCar(p, car);
    return true;
  }
  drive(p, car, center, input, world, dt);
  sit(p, car, center);
  return true;
}
