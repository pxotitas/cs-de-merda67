import {
  DoubleSide,
  FrontSide,
  MeshBasicMaterial,
  MeshLambertMaterial,
  NearestFilter,
  NearestMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Material,
} from 'three';

/** Nome do material = nome do PNG em public/textures. */
export const SOLID = [
  'burlap',
  'cobblestone',
  'cobblestone_mossy',
  'dark_planks',
  'dirt',
  'grass_top',
  'leaves',
  'metal',
  'oak_log_side',
  'oak_log_top',
  'oak_planks',
  'plaster',
  'roof_tiles',
  'sand',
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

export type SolidMaterial = (typeof SOLID)[number];
export type CutoutMaterial = (typeof CUTOUT)[number];
export type MaterialName = SolidMaterial | CutoutMaterial | (typeof GLOWING)[number];

export function isCutout(name: MaterialName): name is CutoutMaterial {
  return (CUTOUT as readonly string[]).includes(name);
}

export async function loadMaterials(): Promise<Map<MaterialName, Material>> {
  const loader = new TextureLoader();
  const names: MaterialName[] = [...SOLID, ...GLOWING, ...CUTOUT];
  const entries = await Promise.all(
    names.map(async (name): Promise<[MaterialName, Material]> => {
      const map = await loader.loadAsync(`/textures/${name}.png`);
      map.colorSpace = SRGBColorSpace;
      map.magFilter = NearestFilter;
      map.minFilter = NearestMipmapLinearFilter;
      map.wrapS = map.wrapT = RepeatWrapping;
      map.anisotropy = 4;
      if ((GLOWING as readonly string[]).includes(name)) {
        return [name, new MeshBasicMaterial({ map, vertexColors: true })];
      }
      const cutout = isCutout(name);
      return [
        name,
        new MeshLambertMaterial({
          map,
          vertexColors: true,
          alphaTest: cutout ? 0.5 : 0,
          side: cutout ? DoubleSide : FrontSide,
        }),
      ];
    }),
  );
  return new Map(entries);
}
