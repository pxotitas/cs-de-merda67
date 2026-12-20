import type { BufferGeometry } from 'three';
import { projectUv } from '../pieces/geometry';
import { WEAPONS } from '../sim/weapons';
import { Mesher } from './mesher';
import { SUN_DIRECTION } from './sun';
import { HANDGUNS } from './arms/handguns';
import { LAUNCHERS } from './arms/launchers';
import { LONG_GUNS } from './arms/longGuns';
import { BRAWL } from './arms/brawl';
import { GIZMOS } from './arms/gizmos';
import { TOOLS } from './arms/tools';
import { ODD_MODELS } from './oddModels';
import { WEAPON_MODELS, type WeaponModel } from './weaponModels';
import type { Dress } from './weaponParts';

/** Pixels por metro acima do mapa: a arma fica colada na câmera. */
const PIXELS = 7;
const MODELS: Record<string, WeaponModel> = { ...WEAPON_MODELS, ...ODD_MODELS, ...HANDGUNS, ...LONG_GUNS, ...LAUNCHERS, ...TOOLS, ...BRAWL, ...GIZMOS };
/** O par inteiro, pra ícone e chão, ou só a arma de uma das mãos. */
type Part = 'whole' | 'right' | 'left';
const cache = new Map<string, BufferGeometry>();

export function modelOf(weapon: number): WeaponModel {
  const { id } = WEAPONS[weapon];
  return MODELS[id];
}

/** Quanto a arma da esquerda fica pro lado, ou null se a arma não é um par. */
export function pairOffset(weapon: number): number | null {
  const { offHand, support } = modelOf(weapon);
  return offHand && support ? support[0] : null;
}

function dressOf(weapon: number, part: Part): Dress[] {
  const { parts, offHand } = modelOf(weapon);
  const offset = pairOffset(weapon);
  if (!offHand || offset === null || part === 'right') return parts();
  if (part === 'left') return offHand();
  const moved = offHand().map(([material, tint, ...shapes]): Dress => [material, tint, ...shapes.map((shape) => shape.translate(offset, 0, 0))]);
  return [...parts(), ...moved];
}

/** Malha da arma, montada na primeira vez que alguém usa. */
export function weaponGeometry(weapon: number, part: Part = 'whole'): BufferGeometry {
  const key = `${weapon}:${part}`;
  let geometry = cache.get(key);
  if (geometry) return geometry;
  const mesher = new Mesher({ sun: SUN_DIRECTION });
  for (const [material, tint, ...parts] of dressOf(weapon, part)) {
    for (const shape of parts) {
      shape.computeVertexNormals();
      mesher.add({ geometry: projectUv(shape, PIXELS), material }, { tint, shadeFrom: null });
    }
  }
  geometry = mesher.build()[0].geometry;
  cache.set(key, geometry);
  return geometry;
}
