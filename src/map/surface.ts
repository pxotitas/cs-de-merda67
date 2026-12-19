import { collidersOf, type Piece } from '../pieces';
import type { GameMap } from './types';

export const SURFACES = ['stone', 'grass', 'wood', 'snow', 'sand', 'carpet'] as const;
export type Surface = (typeof SURFACES)[number];

const BY_WORD: readonly [word: RegExp, surface: Surface][] = [
  [/carpet|wool|burlap/, 'carpet'],
  [/snow/, 'snow'],
  [/sand|dirt|hay/, 'sand'],
  [/grass|leaves|mushroom/, 'grass'],
  [/plank|oak|log|wood|barrel|books/, 'wood'],
];

const kindOf = (material: string): Surface => BY_WORD.find(([word]) => word.test(material))?.[1] ?? 'stone';

interface Patch {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
  top: number;
  surface: Surface;
}

const known = new WeakMap<GameMap, Patch[]>();
/** Piso fino não tem colisão, então a pessoa pisa um pouco abaixo ou acima dele. */
const CLOSE = 0.22;

function patchesOf(piece: Piece): Patch[] {
  const material = 'material' in piece ? piece.material : piece.kind === 'deck' || piece.kind === 'bridge' ? 'oak_planks' : piece.kind === 'rug' ? 'carpet' : null;
  if (!material) return [];
  const surface = kindOf(material);
  const [x, y, z] = piece.at;
  if (piece.kind === 'floor' || piece.kind === 'rug') {
    const [w, d] = (piece.turn ?? 0) % 2 === 0 ? piece.size : [piece.size[1], piece.size[0]];
    return [{ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2, top: y, surface }];
  }
  return collidersOf(piece).map(({ minX, maxX, minZ, maxZ, maxY }) => ({ minX, maxX, minZ, maxZ, top: maxY, surface }));
}

/** Do que é feito o chão debaixo destes pés. */
export function surfaceAt(map: GameMap, { x, y, z }: { x: number; y: number; z: number }): Surface {
  let patches = known.get(map);
  if (!patches) known.set(map, (patches = map.pieces.flatMap(patchesOf)));
  let best: Patch | null = null;
  for (const patch of patches) {
    if (x < patch.minX || x > patch.maxX || z < patch.minZ || z > patch.maxZ || Math.abs(patch.top - y) > CLOSE) continue;
    if (!best || patch.top >= best.top) best = patch;
  }
  return best?.surface ?? (map.ground ? kindOf(map.ground) : 'stone');
}
