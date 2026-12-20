import { BLAST, PLAYER } from '../sim/config';
import { traceWorld } from '../sim/hitscan';
import { heightOf } from '../sim/player';
import type { PlayerState, World } from '../sim/types';
import type { Projectile } from '../sim/weapons';
import type { Fighter } from './referee';

export interface Point {
  x: number;
  y: number;
  z: number;
}

/** Folga pra explosão encostada na parede não ficar presa dentro dela. */
const SLACK = 0.35;

/** Joga o corpo. Quem está no chão sai dele, senão o atrito come o empurrão. */
export function shove(body: PlayerState, way: Point, speed: number): void {
  body.vx += way.x * speed;
  body.vy = Math.max(body.vy, 0) + way.y * speed;
  body.vz += way.z * speed;
  if (way.y * speed > 1) body.grounded = false;
}

/** Quanto da explosão chega no corpo, de 0 a 1, e pra que lado ela empurra. */
function reachOf(world: World, at: Point, body: PlayerState, radius: number): { strength: number; way: Point } | null {
  const height = heightOf(body);
  const nearest = {
    x: Math.max(body.x - PLAYER.halfWidth, Math.min(at.x, body.x + PLAYER.halfWidth)),
    y: Math.max(body.y, Math.min(at.y, body.y + height)),
    z: Math.max(body.z - PLAYER.halfWidth, Math.min(at.z, body.z + PLAYER.halfWidth)),
  };
  const distance = Math.hypot(nearest.x - at.x, nearest.y - at.y, nearest.z - at.z);
  if (distance > radius) return null;
  const center = { x: body.x - at.x, y: body.y + height / 2 - at.y, z: body.z - at.z };
  const length = Math.hypot(center.x, center.y, center.z) || 1;
  const way = { x: center.x / length, y: center.y / length, z: center.z / length };
  const open = traceWorld(world, { ...at, dx: way.x, dy: way.y, dz: way.z }, length);
  if (open < length - SLACK - PLAYER.halfWidth) return null;
  return { strength: 1 - distance / radius, way };
}

/** Empurra o corpo se a explosão chega nele. Devolve a força, de 0 a 1, ou null. */
export function blastPush(world: World, at: Point, { radius, push }: Projectile, body: PlayerState): number | null {
  const found = reachOf(world, at, body, radius);
  if (!found) return null;
  const { strength, way } = found;
  // Puxando, quem está longe vem mais forte, senão os de perto passavam direto.
  if (push < 0) shove(body, { ...way, y: way.y - BLAST.lift }, push * (1 - 0.6 * strength));
  else shove(body, { ...way, y: way.y + BLAST.lift }, push * (0.4 + 0.6 * strength));
  return strength;
}

export interface BlastHit {
  fighter: Fighter;
  damage: number;
}

/** Explosão: empurra e machuca inimigos e quem atirou. Aliado não sente nada. */
export function blast(world: World, at: Point, projectile: Projectile, damage: number, owner: Fighter | undefined, fighters: readonly Fighter[]): BlastHit[] {
  const hits: BlastHit[] = [];
  for (const fighter of fighters) {
    const { body, combat, id, team } = fighter;
    const self = id === owner?.id;
    if (self && projectile.effect === 'gust') continue;
    if (!body || combat.health <= 0 || (!self && team === owner?.team)) continue;
    const strength = blastPush(world, at, projectile, body);
    if (strength === null) continue;
    const amount = damage * (BLAST.edge + (1 - BLAST.edge) * strength) * (self ? BLAST.self : 1);
    if (amount >= 1) hits.push({ fighter, damage: amount });
  }
  return hits;
}
