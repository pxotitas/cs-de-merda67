/** Nome da textura = nome do PNG 16x16 em public/textures. A ordem vira o índice na placa de vídeo. */
export const BLOCK_TEXTURES = [
  'asphalt',
  'barrel',
  'blade',
  'brick_red',
  'books',
  'burlap',
  'camo',
  'clay',
  'cobblestone',
  'cobblestone_mossy',
  'coxinha',
  'crate',
  'dark_planks',
  'dirt',
  'glove',
  'grass_top',
  'gun_dark',
  'gun_metal',
  'guarana',
  'hay',
  'leaves',
  'metal',
  'oak_log_side',
  'oak_log_top',
  'oak_planks',
  'plaster',
  'plastic_blue',
  'plastic_orange',
  'plastic_yellow',
  'roof_tiles',
  'sand',
  'sandstone',
  'sandstone_bricks',
  'skin',
  'snow',
  'stone',
  'stone_bricks',
  'stone_bricks_mossy',
  'water',
  'wool_blue',
  'wool_red',
  'wool_white',
  'wallpaper',
  'carpet',
  'ceiling_tile',
  'checker',
  'hieroglyphs',
  'gold',
  'nemes',
] as const;
/** Não recebe luz nem sombra. */
export const GLOWING = ['lantern', 'lamp_panel', 'lava'] as const;
/** Com partes transparentes. */
export const CUTOUT = ['grass', 'golden_poppy', 'mushroom_red', 'triplet_lily', 'glass'] as const;
/** Imagens em public/posters, usadas inteiras. */
export const POSTERS = [
  'gato_sol',
  'cachorro_maca',
  'corinthians',
  'snoopy',
  'sorriso_ronaldo',
  'bandeira_trans',
  'cachorro_chapeu',
  'loopcinema',
  'ovelha',
  'dariacore',
  'salsicha_capa',
  'jolyne',
] as const;
/** Só aparecem soltas, nos mapas com ronda. */
export const ROAMER_PICTURES = ['gato_olhudo', 'cachorro_dino', 'boa_noite'] as const;
export const SCREEN = 'baldi';

/** Têm três desenhos (`nome`, `nome_2`, `nome_3`), sorteados por bloco pra parede não parecer carimbo. */
const VARIED: readonly SolidMaterial[] = [
  'cobblestone',
  'dark_planks',
  'dirt',
  'grass_top',
  'hieroglyphs',
  'oak_planks',
  'sandstone',
  'stone',
  'stone_bricks',
];
/** Cores chapadas de src/render/palette.ts, pintadas na hora em vez de vir de arquivo. */
export const FLAT = 'palette';
const ARRAY_MATERIALS = [...BLOCK_TEXTURES, ...GLOWING, ...CUTOUT, FLAT] as const;

/** Na ordem em que vão pra placa de vídeo. */
export const ARRAY_TEXTURES = ARRAY_MATERIALS.flatMap((name) =>
  isVaried(name) ? [name, `${name}_2`, `${name}_3`] : [name],
);

export type SolidMaterial = (typeof BLOCK_TEXTURES)[number] | (typeof GLOWING)[number];
export type CutoutMaterial = (typeof CUTOUT)[number];
export type PictureMaterial = (typeof POSTERS)[number] | (typeof ROAMER_PICTURES)[number] | typeof SCREEN;
export type ArrayMaterial = (typeof ARRAY_MATERIALS)[number];
export type MaterialName = ArrayMaterial | PictureMaterial;

const LAYERS = new Map<string, number>(ARRAY_TEXTURES.map((name, i) => [name, i]));

/** Posição no conjunto de texturas, ou undefined pros quadros e o telão. */
export function layerOf(name: MaterialName): number | undefined {
  return LAYERS.get(name);
}

export function isCutout(name: MaterialName): boolean {
  return (CUTOUT as readonly string[]).includes(name);
}

export function isVaried(name: MaterialName): boolean {
  return (VARIED as readonly string[]).includes(name);
}

export function isGlowing(name: MaterialName): boolean {
  return (GLOWING as readonly string[]).includes(name);
}
