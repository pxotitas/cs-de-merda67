import {
  DoubleSide,
  MeshBasicMaterial,
  MeshLambertMaterial,
  NearestFilter,
  NearestMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Material,
} from 'three';
import { createScreenTexture } from './screen';

/** Nome do material = nome do PNG em public/textures. */
export const SOLID = [
  'books',
  'burlap',
  'camo',
  'clay',
  'cobblestone',
  'cobblestone_mossy',
  'dark_planks',
  'dirt',
  'glove',
  'grass_top',
  'hay',
  'leaves',
  'metal',
  'oak_log_side',
  'oak_log_top',
  'oak_planks',
  'plaster',
  'roof_tiles',
  'sand',
  'sandstone',
  'sandstone_bricks',
  'skin',
  'stone',
  'stone_bricks',
  'stone_bricks_mossy',
  'water',
  'wool_blue',
  'wool_red',
  'wool_white',
] as const;
export const GLOWING = ['lantern'] as const;
export const CUTOUT = ['grass', 'golden_poppy', 'mushroom_red', 'triplet_lily'] as const;
/** Imagens em public/posters, usadas inteiras. */
export const POSTERS = ['gato_sol', 'sorriso_ronaldo'] as const;
export const SCREEN = 'baldi';

export type SolidMaterial = (typeof SOLID)[number];
export type CutoutMaterial = (typeof CUTOUT)[number];
export type PosterMaterial = (typeof POSTERS)[number];
export type PictureMaterial = PosterMaterial | typeof SCREEN;
export type MaterialName =
  | SolidMaterial
  | CutoutMaterial
  | PictureMaterial
  | (typeof GLOWING)[number];
export type Materials = Map<MaterialName, Material>;

export function isCutout(name: MaterialName): name is CutoutMaterial {
  return (CUTOUT as readonly string[]).includes(name);
}

/** Materiais que não recebem luz nem sombra. */
export function isUnlit(name: MaterialName): boolean {
  return name === SCREEN || (GLOWING as readonly string[]).includes(name);
}

const loader = new TextureLoader();

async function loadPixels(name: string) {
  const map = await loader.loadAsync(`/textures/${name}.png`);
  map.colorSpace = SRGBColorSpace;
  map.magFilter = NearestFilter;
  map.minFilter = NearestMipmapLinearFilter;
  map.wrapS = map.wrapT = RepeatWrapping;
  map.anisotropy = 4;
  return map;
}

export async function loadMaterials(): Promise<Materials> {
  const materials: Materials = new Map();
  materials.set(SCREEN, new MeshBasicMaterial({ map: createScreenTexture(), vertexColors: true }));
  await Promise.all([
    ...SOLID.map(async (name) => {
      materials.set(name, new MeshLambertMaterial({ map: await loadPixels(name), vertexColors: true }));
    }),
    ...GLOWING.map(async (name) => {
      materials.set(name, new MeshBasicMaterial({ map: await loadPixels(name), vertexColors: true }));
    }),
    ...CUTOUT.map(async (name) => {
      const map = await loadPixels(name);
      materials.set(name, new MeshLambertMaterial({ map, vertexColors: true, alphaTest: 0.5, side: DoubleSide }));
    }),
    ...POSTERS.map(async (name) => {
      const map = await loader.loadAsync(`/posters/${name}.jpg`);
      map.colorSpace = SRGBColorSpace;
      map.anisotropy = 4;
      materials.set(name, new MeshLambertMaterial({ map, vertexColors: true }));
    }),
  ]);
  return materials;
}
