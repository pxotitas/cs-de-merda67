import { TICK, TICK_RATE } from '../sim/config';
import { traceWorld, type Ray } from '../sim/hitscan';
import type { PlayerState, World } from '../sim/types';
import type { Projectile } from '../sim/weapons';
import type { Point } from './blast';
import { traceShot, type Target, type TraceResult } from './trace';

export interface Airborne extends Point {
  vx: number;
  vy: number;
  vz: number;
  /** O carro de onde saiu, que não segura o próprio tiro. */
  car?: number;
}

/** Distância em que o projétil nasce da mira, pra não sair de dentro do olho. */
const MUZZLE = 0.35;
/** Quanto do passo de quem joga vai junto com a granada. */
const CARRIED = 0.4;
const BODY_DAMP = 0.15;
const GROUND_DAMP = 0.72;
const PROBE = 0.14;

export const fuseTicks = ({ fuse }: Projectile) => Math.round(fuse * TICK_RATE);

export function throwFrom(world: World, ray: Ray, spec: Projectile, power: number, body: PlayerState | undefined): Airborne {
  const speed = spec.speed * power;
  const free = Math.min(MUZZLE, traceWorld(world, ray, MUZZLE + 0.1, { car: body?.ride }) - 0.1);
  const carried = spec.gravity > 0 && body ? CARRIED : 0;
  return {
    x: ray.x + ray.dx * free,
    y: ray.y + ray.dy * free,
    z: ray.z + ray.dz * free,
    vx: ray.dx * speed + (body?.vx ?? 0) * carried,
    vy: ray.dy * speed,
    vz: ray.dz * speed + (body?.vz ?? 0) * carried,
    car: body?.ride,
  };
}

/**
 * Anda um tick. Devolve o que encostou, se for pra explodir ali; null se continua voando.
 * O convidado usa a mesma conta pra prever onde o próprio foguete cai.
 */
export function fly(world: World, thing: Airborne, spec: Projectile, targets: readonly Target[]): TraceResult | null {
  thing.vy -= spec.gravity * TICK;
  const speed = Math.hypot(thing.vx, thing.vy, thing.vz);
  if (speed < 1e-3) return null;
  const ray = { x: thing.x, y: thing.y, z: thing.z, dx: thing.vx / speed, dy: thing.vy / speed, dz: thing.vz / speed };
  const found = traceShot(world, ray, speed * TICK, targets, { car: thing.car });
  const travelled = found.end.surface === 'air' ? speed * TICK : Math.max(0, found.distance - 0.03);
  thing.x += ray.dx * travelled;
  thing.y += ray.dy * travelled;
  thing.z += ray.dz * travelled;
  if (found.end.surface === 'air') return null;
  if (spec.bounce === 0) return found;
  bounce(world, thing, spec.bounce, found.hit !== null);
  return null;
}

/** Quica no eixo que bateu e perde força nos outros. */
function bounce(world: World, thing: Airborne, keep: number, onBody: boolean): void {
  if (onBody) {
    thing.vx *= -BODY_DAMP;
    thing.vz *= -BODY_DAMP;
    return;
  }
  const still = { x: thing.x, y: thing.y, z: thing.z, dx: 0, dy: 0, dz: 0 };
  let turned = false;
  for (const [velocity, way] of [['vx', 'dx'], ['vy', 'dy'], ['vz', 'dz']] as const) {
    const sign = Math.sign(thing[velocity]);
    if (sign === 0 || traceWorld(world, { ...still, [way]: sign }, PROBE) >= PROBE) {
      thing[velocity] *= GROUND_DAMP;
      continue;
    }
    thing[velocity] *= -keep;
    turned = true;
  }
  // Quina ou rampa: volta por onde veio.
  if (!turned) {
    thing.vx *= -keep;
    thing.vy = Math.abs(thing.vy) * keep;
    thing.vz *= -keep;
  }
}
