import { topAt } from './collision';
import { DRIVE, WHEEL, type Handling } from './driveConfig';
import type { Collider, PlayerState } from './types';

/** Volante, motor, queda e batida: o que carro e kart têm em comum. */
const approach = (value: number, target: number, step: number) => (value < target ? Math.min(target, value + step) : Math.max(target, value - step));
const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

/** Empurra pra fora do que os círculos da frente e de trás encostaram, e tira a velocidade que ia pra dentro. */
export function hitWalls(p: PlayerState, center: { x: number; z: number }, base: number, walls: readonly Collider[]): void {
  for (const along of [DRIVE.axle, -DRIVE.axle]) {
    for (const wall of walls) {
      const cx = center.x - Math.sin(p.heading) * along;
      const cz = center.z - Math.cos(p.heading) * along;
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
      center.x += nx * deep;
      center.z += nz * deep;
      const into = p.vx * nx + p.vz * nz;
      if (into >= 0) continue;
      p.vx -= nx * into * (1 + DRIVE.bounce);
      p.vz -= nz * into * (1 + DRIVE.bounce);
    }
  }
}

export interface Motion extends Handling {
  /** Giro pedido, de -1 a 1 vezes turn. */
  steer: number;
  throttle: number;
  sliding: boolean;
  handbrake: boolean;
}

/** O volante persegue a tecla em vez de pular pra ela, que é o que deixa a curva macia. */
export function turnWheel(p: PlayerState, wanted: number, dt: number): number {
  const easing = Math.abs(wanted) > Math.abs(p.wheel) ? WHEEL.turn : WHEEL.back;
  p.wheel = wanted + (p.wheel - wanted) * Math.exp(-easing * dt);
  if (Math.abs(p.wheel - wanted) < 0.004) p.wheel = wanted;
  return p.wheel;
}

/** Volante, motor e escorregada. Devolve a velocidade pra frente. */
export function roll(p: PlayerState, motion: Motion, dt: number): number {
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

export function fall(p: PlayerState, base: number, floor: number | null, dt: number): number {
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
