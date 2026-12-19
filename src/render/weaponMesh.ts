import type { BufferGeometry } from 'three';
import { projectUv } from '../pieces/geometry';
import { WEAPONS } from '../sim/weapons';
import { Mesher } from './mesher';
import { SUN_DIRECTION } from './sun';
import { HANDGUNS } from './arms/handguns';
import { LAUNCHERS } from './arms/launchers';
import { LONG_GUNS } from './arms/longGuns';
import { TOOLS } from './arms/tools';
import { ODD_MODELS } from './oddModels';
import { WEAPON_MODELS, type WeaponModel } from './weaponModels';

/** Pixels por metro acima do mapa: a arma fica colada na câmera. */
const PIXELS = 7;
const MODELS: Record<string, WeaponModel> = { ...WEAPON_MODELS, ...ODD_MODELS, ...HANDGUNS, ...LONG_GUNS, ...LAUNCHERS, ...TOOLS };
const cache = new Map<number, BufferGeometry>();

export function modelOf(weapon: number): WeaponModel {
  const { id } = WEAPONS[weapon];
  return MODELS[id];
}

/** Malha da arma, montada na primeira vez que alguém usa. */
export function weaponGeometry(weapon: number): BufferGeometry {
  let geometry = cache.get(weapon);
  if (geometry) return geometry;
  const mesher = new Mesher({ sun: SUN_DIRECTION });
  for (const [material, tint, ...parts] of modelOf(weapon).parts()) {
    for (const part of parts) {
      part.computeVertexNormals();
      mesher.add({ geometry: projectUv(part, PIXELS), material }, { tint, shadeFrom: null });
    }
  }
  geometry = mesher.build()[0].geometry;
  cache.set(weapon, geometry);
  return geometry;
}
