import { hits, HALF, isFree, overlapsXZ, topAt } from './collision';
import { PLAYER } from './config';
import type { Collider, PlayerState, World } from './types';

const TOUCH = 0.03;
/** Perto do topo, quem vem do outro lado passa por cima da quina em vez de bater nela. */
const RIDGE = 0.35;

/** Direção pra fora da rampa: side no eixo da inclinação, up na vertical. */
function normalOf(c: Collider): { alongX: boolean; side: number; up: number } {
  const alongX = c.uphill === 'east' || c.uphill === 'west';
  const sign = c.uphill === 'east' || c.uphill === 'south' ? 1 : -1;
  const slope = (c.maxY - c.minY) / (alongX ? c.maxX - c.minX : c.maxZ - c.minZ);
  const length = Math.hypot(slope, 1);
  return { alongX, side: (-sign * slope) / length, up: 1 / length };
}

/** Tira da velocidade a parte que entra na rampa. O resto vira deslize. */
function clipVelocity(p: PlayerState, c: Collider): void {
  const { alongX, side, up } = normalOf(c);
  const into = (alongX ? p.vx : p.vz) * side + p.vy * up;
  if (into >= 0) return;
  if (alongX) p.vx -= side * into;
  else p.vz -= side * into;
  p.vy -= up * into;
}

/** Empurra pra fora pelo caminho mais curto. Empurrar só pra cima dava um salto visível no pouso. */
function pushOut(p: PlayerState, c: Collider, solid: readonly Collider[], height: number): void {
  const { alongX, side, up } = normalOf(c);
  const depth = (topAt(c, p.x, p.z) - p.y) * up;
  const x = alongX ? p.x + side * depth : p.x;
  const z = alongX ? p.z : p.z + side * depth;
  if (isFree(solid, x, p.y + up * depth, z, height)) {
    p.x = x;
    p.z = z;
  }
  if (overlapsXZ(c, p.x, p.z)) p.y = Math.max(p.y, topAt(c, p.x, p.z));
}

function touches(c: Collider, p: PlayerState): boolean {
  return overlapsXZ(c, p.x, p.z) && Math.abs(p.y - topAt(c, p.x, p.z)) <= TOUCH;
}

export function isSurfing(surf: readonly Collider[], p: PlayerState): boolean {
  return surf.some((c) => touches(c, p));
}

/** Antes de andar: se já está encostado numa rampa, desliza nela. */
export function slideOnSurf(surf: readonly Collider[], p: PlayerState): void {
  for (const c of surf) {
    if (touches(c, p)) clipVelocity(p, c);
  }
}

/** Depois de andar: resolve quem entrou numa rampa, pela face certa. */
export function resolveSurf(
  { solid, surf }: World,
  p: PlayerState,
  from: { x: number; y: number; z: number },
  height: number,
): void {
  for (const c of surf) {
    if (!hits(c, p.x, p.y, p.z, height)) continue;

    if (from.y + height <= c.minY + TOUCH) {
      p.y = c.minY - height;
      p.vy = Math.min(0, p.vy);
      continue;
    }

    const alongX = c.uphill === 'east' || c.uphill === 'west';
    const endAxis = alongX ? 'z' : 'x';
    const slopeAxis = alongX ? 'x' : 'z';
    const [endMin, endMax] = alongX ? [c.minZ, c.maxZ] : [c.minX, c.maxX];
    const before = from[endAxis];
    if (before + HALF <= endMin + TOUCH || before - HALF >= endMax - TOUCH) {
      p[endAxis] = before < endMin ? endMin - HALF : endMax + HALF;
      if (alongX) p.vz = 0;
      else p.vx = 0;
      continue;
    }

    // Bateu por fora, abaixo da beirada: é parede. Sem isto o jogador era puxado pra cima da rampa.
    const { side } = normalOf(c);
    const lowEdge = side < 0 ? (alongX ? c.minX : c.minZ) : alongX ? c.maxX : c.maxZ;
    const outside = (from[slopeAxis] - lowEdge) * Math.sign(side) >= HALF - TOUCH;
    if (outside && from.y < c.minY - PLAYER.airStepHeight) {
      p[slopeAxis] = lowEdge + Math.sign(side) * HALF;
      if (alongX) p.vx = 0;
      else p.vz = 0;
      continue;
    }

    const risesForward = c.uphill === 'east' || c.uphill === 'south';
    const back = risesForward ? (alongX ? c.maxX : c.maxZ) : alongX ? c.minX : c.minZ;
    const cameFromBack = risesForward
      ? from[slopeAxis] - HALF >= back - TOUCH
      : from[slopeAxis] + HALF <= back + TOUCH;
    if (cameFromBack && from.y < c.maxY - RIDGE) {
      p[slopeAxis] = risesForward ? back + HALF : back - HALF;
      if (alongX) p.vx = 0;
      else p.vz = 0;
      continue;
    }

    pushOut(p, c, solid, height);
    clipVelocity(p, c);
  }
}
