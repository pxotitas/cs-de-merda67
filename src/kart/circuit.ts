import type { Atmosphere, GameMap, Spawn } from '../map/types';
import type { Piece } from '../pieces';
import { seeded } from '../pieces/geometry';
import type { TrackLook } from '../pieces/track';
import type { Turn } from '../pieces/types';
import type { SolidMaterial } from '../render/materials';
import { Track, type TrackPlan } from '../sim/track';

type At = readonly [x: number, y: number, z: number];

/** Enfeites sorteados em volta da pista. */
export interface Scatter {
  count: number;
  /** Raio do enfeite: nada encosta no asfalto. */
  room: number;
  /** Distância do muro, do mais perto ao mais longe. */
  from: number;
  to: number;
  make: (at: At, turn: Turn, random: () => number) => Piece;
}

export interface CircuitPlan {
  id: string;
  name: string;
  about: string;
  track: TrackPlan;
  look: TrackLook;
  ground: SolidMaterial | null;
  air: Atmosphere;
  scatter: readonly Scatter[];
  /** Enfeites com lugar certo. */
  pieces?: Piece[];
  /** Fileiras de caixa de item: onde ficam na volta (0 a 1). */
  boxes: readonly number[];
  indoor?: boolean;
}

/** O que a corrida precisa saber da pista além do traçado. */
export const BOX_ROWS = new Map<string, readonly number[]>();

const MARGIN = 45;
const TRIES = 14;
/** Um palmo acima do terreno, senão os dois brigam pelo mesmo pixel. */
const LIFT = 0.16;
export const GRID = { first: 5, gap: 3.4, lane: 2.4 };
const SLOTS = 10;

/** Largada em duas filas, atrás da linha. */
function gridOf(track: Track): Spawn[] {
  return Array.from({ length: SLOTS }, (_, i): Spawn => {
    const { x, y, z, dx, dz } = track.at(-GRID.first - i * GRID.gap, i % 2 ? GRID.lane : -GRID.lane);
    return { team: i % 2 ? 'red' : 'blue', x, y: y + 0.05, z, yaw: Math.atan2(-dx, -dz) };
  });
}

function sprinkle(track: Track, { count, room, from, to, make }: Scatter, seed: number): Piece[] {
  const random = seeded(seed, count, room);
  const limit = track.plan.width / 2 + track.plan.shoulder;
  const clear = (x: number, z: number) => track.spots.every((spot) => Math.hypot(spot.x - x, spot.z - z) > limit + room + from * 0.5);
  const taken: { x: number; z: number }[] = [];
  return Array.from({ length: count }).flatMap((): Piece[] => {
    for (let i = 0; i < TRIES; i++) {
      const side = (limit + room + from + random() * (to - from)) * (random() < 0.5 ? -1 : 1);
      const { x, z } = track.at(random() * track.length, side);
      if (!clear(x, z) || taken.some((other) => Math.hypot(other.x - x, other.z - z) < room * 2)) continue;
      taken.push({ x, z });
      return [make([Math.round(x * 10) / 10, 0, Math.round(z * 10) / 10], Math.floor(random() * 4) as Turn, random)];
    }
    return [];
  });
}

/** Monta uma pista de kart a partir do traçado. Nada em volta tem colisão nem quebra: o muro é a conta do traçado. */
export function circuit({ id, name, about, track: flat, look, ground, air, scatter, pieces = [], boxes, indoor }: CircuitPlan): GameMap {
  const plan: TrackPlan = { ...flat, points: flat.points.map(([x, z, y = 0]) => [x, z, y + LIFT] as const) };
  const track = new Track(plan);
  const reach = (axis: 'x' | 'z') => Math.ceil(Math.max(...track.spots.map((spot) => Math.abs(spot[axis]))) + MARGIN);
  BOX_ROWS.set(id, boxes);
  const around = [...pieces, ...scatter.flatMap((one, i) => sprinkle(track, one, i + 1))].map((piece) => ({ ...piece, steady: true }));
  return {
    id,
    name,
    about,
    track: plan,
    pieces: [{ kind: 'track', at: [0, 0, 0], plan, look }, ...around],
    scenery: [],
    posterSpots: [],
    snacks: [],
    spawns: gridOf(track),
    halfSize: [reach('x'), reach('z')],
    ground,
    voidY: -60,
    atmosphere: air,
    indoor,
  };
}
