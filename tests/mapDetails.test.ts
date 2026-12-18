import { describe, expect, it } from 'vitest';
import { MAPS } from '../src/map';
import { createWorld } from '../src/map/world';
import { collidersOf, type Piece } from '../src/pieces';
import { box } from '../src/pieces/geometry';
import { placeCollider } from '../src/pieces/transform';
import { PALETTE, PALETTE_SIDE } from '../src/render/palette';
import { isFree } from '../src/sim/collision';
import { PLAYER } from '../src/sim/config';
import type { Collider } from '../src/sim/types';

/** Folga que ninguém percebe entre duas peças encostadas. */
const GAP = 0.09;
/** Onde passam os fios do poste. */
const WIRES = { y: 5, height: 2 };
/** Passos livres que uma porta precisa ter de cada lado. */
const DOORSTEP = 1;

const touches = (a: Collider, b: Collider) =>
  a.minX - GAP < b.maxX && b.minX - GAP < a.maxX && a.minY - GAP < b.maxY && b.minY - GAP < a.maxY && a.minZ - GAP < b.maxZ && b.minZ - GAP < a.maxZ;

/** Quanto dá pra uma peça entrar na outra sem aparecer. */
const CROSSING = 0.085;
/** Planta, pedra e chão entram uns nos outros de propósito. */
const SOFT: readonly Piece['kind'][] = ['island', 'hill', 'hedge', 'bush', 'rock'];
/** Partes de construção se encaixam. */
const STRUCTURE: readonly Piece['kind'][] = ['wall', 'opening', 'corner', 'ring', 'roof', 'tower', 'block'];

/** Peças em que se pisa ou que ficam no alto. */
const WALKABLE: readonly Piece['kind'][] = ['floor', 'stairs', 'bridge', 'deck', 'island', 'ramp', 'rug', 'plants', 'awning'];
/** Parte do vão, no meio, que precisa ficar livre. */
const CLEAR_WIDTH = 0.8;
/** Raio de uma moita da cerca viva. */
const HEDGE_RADIUS = 0.75;

/** O corpo da peça, contando as plantas, que não têm colisão mas tapam a vista. */
function bodyOf(piece: Piece): Collider[] {
  if (piece.kind === 'hedge') return [placeCollider(box(piece.length + HEDGE_RADIUS, 2, HEDGE_RADIUS * 2), piece)];
  if (piece.kind === 'bush') return [placeCollider(box((piece.size ?? 1) * 1.2, 1, (piece.size ?? 1) * 1.2), piece)];
  return collidersOf(piece);
}

/** A menor das três medidas em que duas caixas se cruzam. */
const overlap = (a: Collider, b: Collider) =>
  Math.min(Math.min(a.maxX, b.maxX) - Math.max(a.minX, b.minX), Math.min(a.maxY, b.maxY) - Math.max(a.minY, b.minY), Math.min(a.maxZ, b.maxZ) - Math.max(a.minZ, b.minZ));

const where = (piece: Piece) => `${piece.kind} em ${piece.at.map((n) => n.toFixed(1)).join(', ')}`;

/** Peças que não chegam no chão nem encostadas em outras que chegam. */
function floating(pieces: readonly Piece[]): Piece[] {
  const waiting = pieces.map((piece) => ({ piece, colliders: collidersOf(piece) })).filter(({ colliders }) => colliders.length > 0);
  const grounded = waiting.filter(({ colliders }) => colliders.some((c) => c.minY < GAP));
  let loose = waiting.filter((item) => !grounded.includes(item));
  for (let item = grounded.pop(); item; item = grounded.pop()) {
    const { colliders } = item;
    const held = loose.filter((other) => other.colliders.some((a) => colliders.some((b) => touches(a, b))));
    grounded.push(...held);
    loose = loose.filter((other) => !held.includes(other));
  }
  return loose.map(({ piece }) => piece);
}

describe.each(MAPS.map((map) => [map.name, map] as const))('acabamento de %s', (_, map) => {
  // Nos mapas suspensos, ilha e pulo no ar são de propósito.
  it.runIf(map.ground !== null)('nada flutua', () => {
    expect(floating(map.pieces).map(where)).toEqual([]);
  });

  it('nenhum objeto atravessa outro', () => {
    const solid = map.pieces.filter(({ kind }) => !SOFT.includes(kind)).map((piece) => ({ piece, colliders: collidersOf(piece) }));
    const crossing = solid.flatMap((one, i) =>
      solid.slice(i + 1).filter((other) => {
        if (STRUCTURE.includes(one.piece.kind) && STRUCTURE.includes(other.piece.kind)) return false;
        return one.colliders.some((a) => other.colliders.some((b) => overlap(a, b) > CROSSING));
      }).map((other) => `${where(one.piece)} e ${where(other.piece)}`),
    );
    expect(crossing).toEqual([]);
  });

  it('todo fio de poste chega em outro poste ou numa parede', () => {
    const loose = map.pieces.filter((piece) => {
      if (piece.kind !== 'pole' || !piece.wires) return false;
      const end = placeCollider(box(0.6, WIRES.height, 0.8, 0, WIRES.y, -piece.wires), piece);
      return !map.pieces.some((other) => other !== piece && collidersOf(other).some((c) => touches(end, c)));
    });
    expect(loose.map(where)).toEqual([]);
  });

  it('nada tapa a passagem de um arco ou porta', () => {
    const things = map.pieces.filter(({ kind }) => !STRUCTURE.includes(kind) && !WALKABLE.includes(kind)).map((piece) => ({ piece, colliders: bodyOf(piece) }));
    const blocked = map.pieces.flatMap((piece) => {
      if (piece.kind !== 'opening' || piece.hole.sill) return [];
      const lane = placeCollider(box(piece.hole.width * CLEAR_WIDTH, PLAYER.height, piece.size[2] + DOORSTEP * 2, 0, 0.1), piece);
      return things.filter(({ colliders }) => colliders.some((c) => overlap(lane, c) > 0)).map((thing) => `${where(thing.piece)} tapa ${where(piece)}`);
    });
    expect(blocked).toEqual([]);
  });

  it('nenhuma porta dá direto numa parede', () => {
    const world = createWorld(map);
    const colliders = [...world.solid, ...world.surf];
    const blocked = map.pieces.filter((piece) => {
      if (piece.kind !== 'opening' || piece.hole.sill) return false;
      const reach = piece.hole.width / 2 - PLAYER.halfWidth - 0.02;
      return [-1, 1].some((side) => {
        const steps = [0.2, 0.6, DOORSTEP].map((away) => side * (piece.size[2] / 2 + away));
        // Basta um caminho reto, no chão ou subindo um degrau.
        return ![-reach, -reach / 2, 0, reach / 2, reach].some((x) =>
          steps.every((z) => [0.05, 0.2, 0.4, 0.8, 1.2].some((y) => {
            const spot = placeCollider(box(0, 0, 0, x, y, z), piece);
            return isFree(colliders, spot.minX, spot.minY, spot.minZ, PLAYER.height);
          })),
        );
      });
    });
    expect(blocked.map(where)).toEqual([]);
  });
});

it('as cores dos modelos cabem na paleta', () => {
  expect(PALETTE.length).toBeLessThanOrEqual(PALETTE_SIDE ** 2);
});
