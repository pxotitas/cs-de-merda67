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

  it('todo fio de poste chega em outro poste ou numa parede', () => {
    const loose = map.pieces.filter((piece) => {
      if (piece.kind !== 'pole' || !piece.wires) return false;
      const end = placeCollider(box(0.6, WIRES.height, 0.8, 0, WIRES.y, -piece.wires), piece);
      return !map.pieces.some((other) => other !== piece && collidersOf(other).some((c) => touches(end, c)));
    });
    expect(loose.map(where)).toEqual([]);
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
