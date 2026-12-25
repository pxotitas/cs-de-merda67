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

/** O traçado é desenhado pequeno e esticado aqui. Altura e largura crescem menos, senão vira serra e avenida. */
const STRETCH = { plan: 2, height: 1.35, width: 1.25, crowd: 2.2 };
const MARGIN = 60;
const TRIES = 14;
/** Um palmo acima do terreno, senão os dois brigam pelo mesmo pixel. */
const LIFT = 0.16;
export const GRID = { first: 5, gap: 3.4, lane: 2.4 };
const SLOTS = 10;

/** Miudeza que todo campo aberto ganha. */
const MEADOW: readonly Scatter[] = [
  { count: 40, room: 0.8, from: 0.5, to: 14, make: (at) => ({ kind: 'bush', at, size: 1 }) },
  { count: 22, room: 1.4, from: 1, to: 22, make: (at, _, random) => ({ kind: 'rock', at, size: [1 + random(), 0.6 + random(), 1 + random()] }) },
];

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

/** Enfeite com lugar certo acompanha o traçado esticado. Água e chão esticam junto. */
function spaced(piece: Piece): Piece {
  const [x, y, z] = piece.at;
  const at: At = [x * STRETCH.plan, y, z * STRETCH.plan];
  return piece.kind === 'floor' ? { ...piece, at, size: [piece.size[0] * STRETCH.plan, piece.size[1] * STRETCH.plan] } : { ...piece, at };
}

/** Monta uma pista de kart a partir do traçado. Nada em volta tem colisão nem quebra: o muro é a conta do traçado. */
export function circuit({ id, name, about, track: flat, look, ground, air, scatter, pieces = [], boxes, indoor }: CircuitPlan): GameMap {
  const plan: TrackPlan = {
    ...flat,
    width: flat.width * STRETCH.width,
    points: flat.points.map(([x, z, y = 0]) => [x * STRETCH.plan, z * STRETCH.plan, y * STRETCH.height + LIFT] as const),
  };
  const track = new Track(plan);
  const reach = (axis: 'x' | 'z') => Math.ceil(Math.max(...track.spots.map((spot) => Math.abs(spot[axis]))) + MARGIN);
  BOX_ROWS.set(id, boxes);
  const details = ground === 'grass_top' && !indoor ? [...scatter, ...MEADOW] : scatter;
  const around = [...pieces.map(spaced), ...details.flatMap((one, i) => sprinkle(track, { ...one, count: Math.round(one.count * STRETCH.crowd) }, i + 1))].map((piece) => ({ ...piece, steady: true }));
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
