import { PLAYER } from './sim/config';
import { traceWorld } from './sim/hitscan';
import type { World } from './sim/types';

interface Point {
  x: number;
  y: number;
  z: number;
}

/** Abertura do olhar do boneco, um pouco maior que a da tela. */
const VIEW_COSINE = Math.cos((62 * Math.PI) / 180);
/** Colado no boneco sempre dá pra ver. */
const CLOSE = 1.5;
const SHOULDER = 0.28;

/**
 * O boneco enxerga este jogador? Fora da primeira pessoa a câmera passa da quina da parede,
 * então quem os olhos não alcançam não é desenhado.
 */
export function canSee(world: World, eye: Point, forward: Point, body: Point & { crouched: boolean }): boolean {
  const height = body.crouched ? PLAYER.crouchHeight : PLAYER.height;
  const flat = Math.hypot(body.x - eye.x, body.z - eye.z) || 1;
  const side = { x: ((body.z - eye.z) / flat) * SHOULDER, z: (-(body.x - eye.x) / flat) * SHOULDER };
  return [[0, height - 0.2], [1, height * 0.7], [-1, height * 0.7], [0, 0.4]].some(([across, up]) => {
    const way = { x: body.x + side.x * across - eye.x, y: body.y + up - eye.y, z: body.z + side.z * across - eye.z };
    const distance = Math.hypot(way.x, way.y, way.z);
    if (distance < CLOSE) return true;
    const ray = { ...eye, dx: way.x / distance, dy: way.y / distance, dz: way.z / distance };
    if (ray.dx * forward.x + ray.dy * forward.y + ray.dz * forward.z < VIEW_COSINE) return false;
    return traceWorld(world, ray, distance, { sight: true }) >= distance;
  });
}
