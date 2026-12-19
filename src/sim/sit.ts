import { isFree } from './collision';
import { PLAYER } from './config';
import type { PlayerInput, PlayerState, World } from './types';

/** Até onde, na horizontal, dá pra sentar. */
const REACH = 1.5;
/** Diferença de altura aceita entre os pés e o chão do assento. */
const LEVEL = 0.9;
/** Quanto a altura dos pés fica abaixo do assento, pra bunda do boneco encostar nele e a cabeça bater com a de quem está agachado. */
export const SINK = 0.12;
/** Onde tentar pôr os pés ao levantar, em volta do assento: primeiro pra onde o jogador olha. */
const AWAY = [0.8, 1.1];
const TURNS = [0, 1, -1, 2, -2, 3, -3, 4].map((n) => (n * Math.PI) / 4);

/** O assento mais perto que dá pra usar, ou -1. */
export function nearestSpot(world: World, p: PlayerState): number {
  let best = -1;
  let near = REACH;
  world.spots?.forEach((spot, i) => {
    const distance = Math.hypot(spot.x - p.x, spot.z - p.z);
    if (spot.gone || distance >= near || Math.abs(p.y - spot.base) > LEVEL) return;
    best = i;
    near = distance;
  });
  return best;
}

function pin(p: PlayerState, x: number, y: number, z: number): void {
  Object.assign(p, { x, y: y - SINK, z, vx: 0, vy: 0, vz: 0, grounded: true, crouched: true });
}

function standUp(p: PlayerState, input: PlayerInput, world: World): void {
  const spot = world.spots?.[p.sitting];
  p.sitting = -1;
  p.crouched = false;
  p.vx = 0;
  p.vy = 0;
  p.vz = 0;
  if (!spot) {
    p.grounded = false;
    return;
  }
  const bodies = [...world.solid, ...world.surf, ...(world.parked ?? [])];
  const lookX = -Math.sin(input.yaw);
  const lookZ = -Math.cos(input.yaw);
  for (const away of AWAY) {
    for (const turn of TURNS) {
      const x = spot.x + (lookX * Math.cos(turn) - lookZ * Math.sin(turn)) * away;
      const z = spot.z + (lookX * Math.sin(turn) + lookZ * Math.cos(turn)) * away;
      if (!isFree(bodies, x, spot.base, z, PLAYER.height)) continue;
      Object.assign(p, { x, y: spot.base, z, grounded: true });
      return;
    }
  }
  Object.assign(p, { x: spot.x, y: spot.y, z: spot.z, grounded: false });
}

/**
 * Sentar e levantar, que valem no aperto da tecla de usar e não enquanto ela fica segurada.
 * Devolve true quando o tick foi gasto com isso: sentado não anda.
 */
export function stepSitting(p: PlayerState, input: PlayerInput, world: World): boolean {
  const pressed = input.use && !p.usedLast;
  p.usedLast = input.use;
  if (p.sitting >= 0) {
    const spot = world.spots?.[p.sitting];
    if (!spot || spot.gone || pressed || input.jump) standUp(p, input, world);
    else pin(p, spot.x, spot.y, spot.z);
    return true;
  }
  if (!pressed || !p.grounded) return false;
  const found = nearestSpot(world, p);
  if (found < 0) return false;
  const spot = world.spots![found];
  p.sitting = found;
  pin(p, spot.x, spot.y, spot.z);
  return true;
}