import { traceCars } from './carHull';
import type { Collider, World } from './types';

export interface Ray {
  x: number;
  y: number;
  z: number;
  dx: number;
  dy: number;
  dz: number;
}

export type BodyPart = 'head' | 'chest' | 'legs';

/** Direção da mira: yaw 0 olha pro norte (-z), pitch positivo olha pra cima. */
export function aimRay(x: number, y: number, z: number, yaw: number, pitch: number): Ray {
  const flat = Math.cos(pitch);
  return { x, y, z, dx: -Math.sin(yaw) * flat, dy: Math.sin(pitch), dz: -Math.cos(yaw) * flat };
}

/** Corta o raio por um plano (fora é positivo). Muda near e far no lugar. */
function clip(span: { near: number; far: number }, distance: number, slope: number): boolean {
  if (Math.abs(slope) < 1e-9) return distance <= 0;
  const t = -distance / slope;
  if (slope < 0) span.near = Math.max(span.near, t);
  else span.far = Math.min(span.far, t);
  return span.near <= span.far;
}

function hitCollider(c: Collider, r: Ray, limit: number): number | null {
  const span = { near: 0, far: limit };
  const inside =
    clip(span, c.minX - r.x, -r.dx) &&
    clip(span, r.x - c.maxX, r.dx) &&
    clip(span, c.minZ - r.z, -r.dz) &&
    clip(span, r.z - c.maxZ, r.dz) &&
    clip(span, c.minY - r.y, -r.dy) &&
    clip(span, r.y - c.maxY, r.dy);
  if (!inside) return null;
  if (c.uphill) {
    // Topo inclinado: fora é tudo que passa da linha que liga a beirada baixa à alta.
    const alongX = c.uphill === 'east' || c.uphill === 'west';
    const run = alongX ? c.maxX - c.minX : c.maxZ - c.minZ;
    const rising = c.uphill === 'east' || c.uphill === 'south' ? 1 : -1;
    const slope = ((c.maxY - c.minY) / run) * rising;
    const low = alongX ? (rising > 0 ? c.minX : c.maxX) : rising > 0 ? c.minZ : c.maxZ;
    const top = c.minY + ((alongX ? r.x : r.z) - low) * slope;
    if (!clip(span, r.y - top, r.dy - (alongX ? r.dx : r.dz) * slope)) return null;
  }
  return span.near;
}

export interface TraceOptions {
  /** O carro de onde o raio sai, que não fica na frente dele. */
  car?: number;
  /** É olhar, e não bala: vidro de carro não atrapalha. */
  sight?: boolean;
}

/** Distância até a primeira parede ou carro, ou limit se não houver nada no caminho. */
export function traceWorld(world: World, ray: Ray, limit: number, { car, sight }: TraceOptions = {}): number {
  const { solid, surf, looks } = world;
  let nearest = limit;
  for (const list of looks ? [looks.edge] : [solid, surf]) {
    for (const c of list) nearest = hitCollider(c, ray, nearest) ?? nearest;
  }
  for (const shell of looks?.shells ?? []) nearest = shell.trace(ray, nearest);
  return traceCars(world, ray, nearest, car, sight)?.distance ?? nearest;
}

function hitCylinder(r: Ray, x: number, z: number, radius: number, bottom: number, top: number): number | null {
  const ox = r.x - x;
  const oz = r.z - z;
  const a = r.dx * r.dx + r.dz * r.dz;
  if (a < 1e-9) return null;
  const b = ox * r.dx + oz * r.dz;
  const inside = b * b - a * (ox * ox + oz * oz - radius * radius);
  if (inside < 0) return null;
  const root = Math.sqrt(inside);
  const span = { near: Math.max(0, (-b - root) / a), far: (-b + root) / a };
  if (span.near > span.far) return null;
  if (!clip(span, bottom - r.y, -r.dy) || !clip(span, r.y - top, r.dy)) return null;
  return span.near;
}

/** Cabeça cúbica de meio metro, do tamanho do boneco. */
const HEAD = 0.27;
const HEAD_HEIGHT = 0.533;
const CHEST = 0.28;
const LEGS = 0.22;
const HIP = 0.37;

/** Acerta o boneco? x, y, z é a posição dos pés. */
export function tracePlayer(
  ray: Ray,
  { x, y, z }: { x: number; y: number; z: number },
  height: number,
): { distance: number; part: BodyPart } | null {
  const neck = y + height - HEAD_HEIGHT;
  const hip = y + height * HIP;
  const parts: [BodyPart, number | null][] = [
    ['head', hitCylinder(ray, x, z, HEAD, neck, y + height)],
    ['chest', hitCylinder(ray, x, z, CHEST, hip, neck)],
    ['legs', hitCylinder(ray, x, z, LEGS, y, hip)],
  ];
  let best: { distance: number; part: BodyPart } | null = null;
  for (const [part, distance] of parts) {
    if (distance !== null && (!best || distance < best.distance)) best = { distance, part };
  }
  return best;
}
