import { collidersOf, partsOf, type Piece } from '../pieces';
import { isCutout } from '../render/materials';
import { Shell } from '../sim/shell';
import { isBreakable } from './breaks';
import type { GameMap } from './types';

export interface MapShells {
  fixed: Shell;
  /** Na ordem de breakablesOf. */
  breakables: readonly Shell[];
}

const built = new WeakMap<GameMap, MapShells>();

/** Os triângulos que seguram tiro. Mato e flor são recorte, e bala passa. */
export function skinOf(piece: Piece): Float32Array[] {
  if (collidersOf(piece).length === 0) return [];
  return partsOf(piece)
    .filter(({ material, soft }) => !soft && (material === 'glass' || !isCutout(material)))
    .map(({ geometry }) => (geometry.index ? geometry.toNonIndexed() : geometry).getAttribute('position').array as Float32Array);
}

function join(lists: readonly Float32Array[]): Float32Array {
  const all = new Float32Array(lists.reduce((sum, list) => sum + list.length, 0));
  let at = 0;
  for (const list of lists) {
    all.set(list, at);
    at += list.length;
  }
  return all;
}

/** Montado uma vez por mapa: leva uns décimos de segundo nos grandes. */
export function shellsOf(map: GameMap): MapShells {
  let shells = built.get(map);
  if (!shells) {
    shells = {
      fixed: new Shell(join(map.pieces.filter((piece) => !isBreakable(piece)).flatMap(skinOf))),
      breakables: map.pieces.filter(isBreakable).map((piece) => new Shell(join(skinOf(piece)))),
    };
    built.set(map, shells);
  }
  return shells;
}
