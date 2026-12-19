import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { SolidMaterial } from '../render/materials';
import { KART_RULES } from '../sim/driveConfig';
import { Track, type TrackPlan, type TrackSpot } from '../sim/track';
import type { Part, PieceKind, Placement } from './types';

/** Roupa da pista. */
export interface TrackLook {
  road: SolidMaterial;
  /** Faixas atravessadas, alternando com o asfalto. */
  stripe?: SolidMaterial;
  /** Forro em cima da pista, com luz. */
  ceiling?: SolidMaterial;
  shoulder: SolidMaterial;
  /** Cores que se alternam na zebra e no muro. */
  curbs: readonly [SolidMaterial, SolidMaterial];
  wall: SolidMaterial;
  wallHeight: number;
  /** O barranco de quando a pista sobe. */
  skirt: SolidMaterial;
}

/** Pista de corrida inteira. Não tem caixa de colisão: quem segura o kart é o traçado. */
export interface TrackPiece extends Placement {
  kind: 'track';
  plan: TrackPlan;
  look: TrackLook;
  /** Só a pintura no chão, sem portal, turbo nem barranco. */
  flat?: boolean;
}

type Corner = readonly [x: number, y: number, z: number];

const CURB = 0.55;
const CURB_RISE = 0.04;
const SINK = 0.05;
const WALL_THICK = 0.35;
/** Espessura do viaduto, onde a pista passa por cima dela mesma. */
const DECK = 0.8;
const CLEARANCE = 2.5;
const PAD_RISE = 0.03;
const CHUNKS = 3;
const LAMP = 1.1;

/** Junta quadriláteros por material, com a textura em metros. */
class Strips {
  private readonly sheets = new Map<SolidMaterial, { positions: number[]; uvs: number[] }>();

  /** Cantos no sentido anti-horário de quem vê a face. u e v são os tamanhos dela. */
  quad(material: SolidMaterial, a: Corner, b: Corner, c: Corner, d: Corner, [u0, v0, u1, v1]: readonly [number, number, number, number]): void {
    const sheet = this.sheets.get(material) ?? { positions: [], uvs: [] };
    this.sheets.set(material, sheet);
    sheet.positions.push(...a, ...b, ...c, ...a, ...c, ...d);
    sheet.uvs.push(u0, v0, u1, v0, u1, v1, u0, v0, u1, v1, u0, v1);
  }

  parts(): Part[] {
    return [...this.sheets].map(([material, { positions, uvs }]) => {
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
      geometry.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
      geometry.computeVertexNormals();
      return { geometry, material };
    });
  }
}

const place = ({ x, y, z, dx, dz }: TrackSpot, side: number, rise: number): Corner => [x - dz * side, y + rise, z + dx * side];

/** A pista passa por cima de outro trecho aqui? */
function crossesOver(track: Track, spot: TrackSpot, reach: number): boolean {
  return track.spots.some((other) => spot.y - other.y > CLEARANCE && Math.hypot(other.x - spot.x, other.z - spot.z) < reach);
}

function pave(strips: Strips, track: Track, look: TrackLook, flat: boolean): void {
  const { width, shoulder, walled } = track.plan;
  const { spots, step } = track;
  const half = width / 2;
  const limit = half + shoulder;
  const bridges = spots.map((spot) => crossesOver(track, spot, limit * 2));
  spots.forEach((from, i) => {
    const to = spots[(i + 1) % spots.length];
    const v = i * step;
    const top = (material: SolidMaterial, left: number, right: number, leftRise: number, rightRise: number) =>
      strips.quad(material, place(from, left, leftRise), place(from, right, rightRise), place(to, right, rightRise), place(to, left, leftRise), [left, v, right, v + step]);
    const color = look.curbs[Math.floor(i / 2) % 2];
    top(look.stripe && Math.floor(i / 4) % 2 ? look.stripe : look.road, -half, half, 0, 0);
    if (look.ceiling) roof(strips, look.ceiling, from, to, limit + WALL_THICK, look.wallHeight, v, i % 5 === 0);
    for (const side of [-1, 1]) {
      const span = (near: number, far: number, nearRise: number, farRise: number, material: SolidMaterial) =>
        side > 0 ? top(material, near, far, nearRise, farRise) : top(material, -far, -near, farRise, nearRise);
      span(half - CURB / 2, half + CURB / 2, CURB_RISE, CURB_RISE, color);
      if (shoulder > CURB) span(half + CURB / 2, limit, -SINK, -SINK, look.shoulder);
      /** Face em pé: facing 1 olha pra fora da pista. */
      const upright = (material: SolidMaterial, at: number, low: number, high: number, facing: number) => {
        const [a, b] = side * facing > 0 ? [to, from] : [from, to];
        const [au, bu] = side * facing > 0 ? [v + step, v] : [v, v + step];
        const tall = (spot: TrackSpot) => (Number.isFinite(low) ? low : -spot.y);
        strips.quad(material, place(b, at * side, tall(b)), place(a, at * side, tall(a)), place(a, at * side, high), place(b, at * side, high), [bu, 0, au, high - (Number.isFinite(low) ? low : -from.y)]);
      };
      const { wallHeight } = look;
      if (walled) {
        const brick = look.wall === look.curbs[0] ? color : look.wall;
        upright(brick, limit, -SINK, wallHeight, -1);
        span(limit, limit + WALL_THICK, wallHeight, wallHeight, brick);
        upright(brick, limit + WALL_THICK, -SINK, wallHeight, 1);
      }
      const edge = walled ? limit + WALL_THICK : limit;
      if (flat) continue;
      const floating = bridges[i] || !walled;
      if (floating || from.y > 0.1 || to.y > 0.1) upright(look.skirt, edge, floating ? -DECK : -Infinity, -SINK, 1);
    }
    if (!flat && (bridges[i] || !walled)) {
      const edge = walled ? limit + WALL_THICK : limit;
      strips.quad(look.skirt, place(from, edge, -DECK), place(from, -edge, -DECK), place(to, -edge, -DECK), place(to, edge, -DECK), [0, v, edge * 2, v + step]);
    }
  });
}

function roof(strips: Strips, material: SolidMaterial, from: TrackSpot, to: TrackSpot, edge: number, height: number, v: number, lit: boolean): void {
  const under = (cloth: SolidMaterial, reach: number, rise: number) =>
    strips.quad(cloth, place(from, reach, rise), place(from, -reach, rise), place(to, -reach, rise), place(to, reach, rise), [0, v, reach * 2, v + 2]);
  under(material, edge, height);
  if (lit) under('lamp_panel', LAMP, height - SINK);
}

/** Tapete deitado na pista, acompanhando a curva. */
function mat(strips: Strips, track: Track, material: SolidMaterial, from: number, length: number, left: number, right: number, rise: number, endRise = rise): void {
  for (let i = 0; i < CHUNKS; i++) {
    const [a, b] = [i / CHUNKS, (i + 1) / CHUNKS];
    const [near, far] = [track.at(from + length * a), track.at(from + length * b)];
    const [low, high] = [rise + (endRise - rise) * a, rise + (endRise - rise) * b];
    strips.quad(material, place(near, left, low), place(near, right, low), place(far, right, high), place(far, left, high), [left, length * a, right, length * b]);
  }
}

function decorate(strips: Strips, track: Track): void {
  const { width, pads = [], jumps = [] } = track.plan;
  const half = width / 2;
  mat(strips, track, 'checker', -0.9, 1.8, -half, half, PAD_RISE);
  const [padLong, padWide] = KART_RULES.padHalf;
  for (const [at, lane] of pads) {
    const middle = lane * (half - padWide);
    const start = at * track.length - padLong;
    mat(strips, track, 'plastic_orange', start, padLong * 2, middle - padWide, middle + padWide, PAD_RISE);
    for (const row of [0.5, 1.9, 3.3]) mat(strips, track, 'lantern', start + row, 0.6, middle - padWide + 0.2, middle + padWide - 0.2, PAD_RISE * 2);
  }
  for (const at of jumps) {
    const start = at * track.length - KART_RULES.jumpHalf;
    const long = KART_RULES.jumpHalf * 2;
    mat(strips, track, 'plastic_yellow', start, long, -half + 0.4, half - 0.4, PAD_RISE, 0.7);
    const end = track.at(start + long);
    strips.quad('plastic_yellow', place(end, half - 0.4, 0), place(end, -half + 0.4, 0), place(end, -half + 0.4, 0.7), place(end, half - 0.4, 0.7), [0, 0, width, 0.7]);
  }
  arch(strips, track);
}

/** Portal da largada: dois postes e a faixa quadriculada. */
function arch(strips: Strips, track: Track): void {
  const spot = track.at(0);
  const reach = track.plan.width / 2 + track.plan.shoulder + WALL_THICK / 2;
  const box = (material: SolidMaterial, left: number, right: number, low: number, high: number, deep: number) => {
    const corner = (side: number, rise: number, along: number): Corner => {
      const [x, y, z] = place(spot, side, rise);
      return [x + spot.dx * along, y, z + spot.dz * along];
    };
    for (const face of [1, -1]) {
      const [a, b] = face > 0 ? [right, left] : [left, right];
      strips.quad(material, corner(a, low, face * deep), corner(b, low, face * deep), corner(b, high, face * deep), corner(a, high, face * deep), [0, 0, right - left, high - low]);
      const side = face > 0 ? right : left;
      strips.quad(material, corner(side, low, -face * deep), corner(side, low, face * deep), corner(side, high, face * deep), corner(side, high, -face * deep), [0, 0, deep * 2, high - low]);
    }
    strips.quad(material, corner(left, low, deep), corner(right, low, deep), corner(right, low, -deep), corner(left, low, -deep), [0, 0, right - left, deep * 2]);
    strips.quad(material, corner(left, high, -deep), corner(right, high, -deep), corner(right, high, deep), corner(left, high, deep), [0, 0, right - left, deep * 2]);
  };
  box('wool_red', -reach - 0.3, -reach + 0.3, -0.1, 6.4, 0.3);
  box('wool_red', reach - 0.3, reach + 0.3, -0.1, 6.4, 0.3);
  box('checker', -reach + 0.3, reach - 0.3, 5, 6.4, 0.2);
}

export const track: PieceKind<TrackPiece> = {
  colliders: () => [],
  build: ({ plan, look, flat = false }) => {
    const strips = new Strips();
    const line = new Track(plan);
    pave(strips, line, look, flat);
    if (!flat) decorate(strips, line);
    return strips.parts();
  },
};
