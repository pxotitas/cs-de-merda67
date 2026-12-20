import {
  DataArrayTexture,
  MeshBasicMaterial,
  NearestFilter,
  NearestMipmapLinearFilter,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
} from 'three';
import { ARRAY_TEXTURES, FLAT, POSTERS, ROAMER_PICTURES, SCREEN, type PictureMaterial } from './materials';
import { loadKit } from '../pieces/kit';
import { COAT_NAMES, drawFur, FUR_BASE } from './fur';
import { drawPalette } from './palette';
import { createScreenTexture } from './screen';

/** Lado das texturas: as originais, e as pintadas por cima delas. */
const SIZE = { normal: 16, hd: 64 };
export type Detail = keyof typeof SIZE;
const SKIN_SIZE = 256;
const TEAM_COLORS = ['#2f62b8', '#b8302c'];

export interface Assets {
  /** Todas as texturas de bloco numa só, pra desenhar o mapa sem trocar de textura. */
  blocks: DataArrayTexture;
  /** Pano azul e vermelho dos times, a paleta e as pelagens. */
  skins: DataArrayTexture;
  pictures: Map<PictureMaterial, MeshBasicMaterial>;
  sun: Texture;
  moon: Texture;
}

async function loadPixels(url: string, size: number): Promise<Uint8ClampedArray> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, size, size).data;
}

export async function loadBlocks(detail: Detail): Promise<DataArrayTexture> {
  const size = SIZE[detail];
  const folder = detail === 'hd' ? 'textures-hd' : 'textures';
  const layers = await Promise.all(ARRAY_TEXTURES.map((name) => (name === FLAT ? drawPalette(size) : loadPixels(`/${folder}/${name}.png`, size))));
  return toArrayTexture(layers, size);
}

/** Copia de cima pra baixo pra de baixo pra cima, que é como a placa de vídeo lê. */
function toArrayTexture(layers: readonly Uint8ClampedArray[], size: number): DataArrayTexture {
  const data = new Uint8Array(size * size * 4 * layers.length);
  layers.forEach((layer, i) => {
    for (let y = 0; y < size; y++) {
      data.set(layer.subarray(y * size * 4, (y + 1) * size * 4), (i * size + (size - 1 - y)) * size * 4);
    }
  });
  const texture = new DataArrayTexture(data, size, size, layers.length);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 2;
  texture.needsUpdate = true;
  return texture;
}

async function loadSkins(): Promise<DataArrayTexture> {
  const fur = await loadPixels(`/${FUR_BASE}`, SIZE.hd);
  const plain = (color: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16));
    const pixels = new Uint8ClampedArray(SKIN_SIZE * SKIN_SIZE * 4);
    for (let i = 0; i < pixels.length; i += 4) pixels.set([r, g, b, 255], i);
    return pixels;
  };
  return toArrayTexture([...TEAM_COLORS.map(plain), drawPalette(SKIN_SIZE), ...COAT_NAMES.map((coat) => drawFur(coat, fur, SKIN_SIZE))], SKIN_SIZE);
}

const HUNG = [...POSTERS, ...ROAMER_PICTURES];

export async function loadAssets(detail: Detail): Promise<Assets> {
  const loader = new TextureLoader();
  const load = async (url: string) => {
    const texture = await loader.loadAsync(url);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  };
  const [blocks, skins, , sun, moon, ...posters] = await Promise.all([
    loadBlocks(detail),
    loadSkins(),
    loadKit(),
    loader.loadAsync('/sky/sun.webp'),
    loader.loadAsync('/sky/moon.webp'),
    ...HUNG.map((name) => load(`/posters/${name}.jpg`)),
  ]);
  const pictures = new Map<PictureMaterial, MeshBasicMaterial>();
  HUNG.forEach((name, i) => pictures.set(name, new MeshBasicMaterial({ map: posters[i], color: '#d8d8d8' })));
  pictures.set(SCREEN, new MeshBasicMaterial({ map: createScreenTexture() }));
  return { blocks, skins, pictures, sun, moon };
}
