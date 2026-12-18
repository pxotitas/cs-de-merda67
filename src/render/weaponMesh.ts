import type { BufferGeometry } from 'three';
import { projectUv } from '../pieces/geometry';
import { WEAPONS } from '../sim/weapons';
import { Mesher } from './mesher';
import { SUN_DIRECTION } from './sun';
import { WEAPON_MODELS, type WeaponModel } from './weaponModels';

/** Pixels por metro acima do mapa: a arma fica colada na câmera. */
const PIXELS = 7;
const cache = new Map<number, BufferGeometry>();

export function modelOf(weapon: number): WeaponModel {
  return WEAPON_MODELS[WEAPONS[weapon].id];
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
