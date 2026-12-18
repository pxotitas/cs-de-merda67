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
import { ARRAY_TEXTURES, FLAT, POSTERS, SCREEN, type PictureMaterial } from './materials';
import { loadKit } from '../pieces/kit';
import { FLOCK, PEOPLE, TROLLS } from '../sim/characters';
import { COAT_NAMES, drawFur, FUR_BASE } from './fur';
import { drawPalette } from './palette';
import { createScreenTexture } from './screen';

/** Lado das texturas: as originais, e as pintadas por cima delas. */
const SIZE = { normal: 16, hd: 64 };
export type Detail = keyof typeof SIZE;
const SKIN_SIZE = 256;
const SKIN_COLUMNS = 6;
const VESTS = ['#2f62b8', '#b8302c'];

export interface Assets {
  /** Todas as texturas de bloco numa só, pra desenhar o mapa sem trocar de textura. */
  blocks: DataArrayTexture;
  /** Uma camada por personagem, depois os coletes azul e vermelho, as cores das fantasias e as pelagens das ovelhas. */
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
  // As pernas dos bonecos usam coordenada negativa, que só funciona dando a volta.
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 2;
  texture.needsUpdate = true;
  return texture;
}

/** Os dois algarismos das costas, em quadradinhos de 5 por 7. */
const DIGITS = [['01110', '10000', '10000', '11110', '10001', '10001', '01110'], ['11111', '00001', '00010', '00100', '01000', '01000', '01000']];

function drawVest(context: CanvasRenderingContext2D, color: string): Uint8ClampedArray {
  context.fillStyle = color;
  context.fillRect(0, 0, SKIN_SIZE, SKIN_SIZE);
  context.fillStyle = 'rgb(255 255 255 / 0.9)';
  context.fillRect(0, SKIN_SIZE - 22, SKIN_SIZE, 10);
  const cell = 17;
  DIGITS.forEach((rows, digit) => {
    rows.forEach((row, y) => {
      [...row].forEach((on, x) => {
        if (on === '1') context.fillRect(36 + digit * cell * 6 + x * cell, 50 + y * cell, cell, cell);
      });
    });
  });
  return context.getImageData(0, 0, SKIN_SIZE, SKIN_SIZE).data;
}

/** Recorta uma folha de roupas, uma por personagem, da esquerda pra direita. */
async function cutSkins(url: string, count: number, context: CanvasRenderingContext2D): Promise<Uint8ClampedArray[]> {
  const image = new Image();
  image.src = url;
  await image.decode();
  return Array.from({ length: count }, (_, i) => {
    context.drawImage(image, -(i % SKIN_COLUMNS) * SKIN_SIZE, -Math.floor(i / SKIN_COLUMNS) * SKIN_SIZE);
    return context.getImageData(0, 0, SKIN_SIZE, SKIN_SIZE).data;
  });
}

async function loadSkins(): Promise<DataArrayTexture> {
  const canvas = Object.assign(document.createElement('canvas'), { width: SKIN_SIZE, height: SKIN_SIZE });
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  const layers = [...(await cutSkins('/characters/skins.webp', PEOPLE.length, context)), ...(await cutSkins('/characters/trolls.webp', TROLLS.length, context))];
  // As ovelhas não usam roupa pintada, mas a camada de cada personagem é a posição dele na lista.
  const blank = new Uint8ClampedArray(SKIN_SIZE * SKIN_SIZE * 4);
  layers.push(...FLOCK.map(() => blank));
  const fur = await loadPixels(`/${FUR_BASE}`, SIZE.hd);
  return toArrayTexture([...layers, ...VESTS.map((color) => drawVest(context, color)), drawPalette(SKIN_SIZE), ...COAT_NAMES.map((coat) => drawFur(coat, fur, SKIN_SIZE))], SKIN_SIZE);
}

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
    ...POSTERS.map((name) => load(`/posters/${name}.jpg`)),
  ]);
  const pictures = new Map<PictureMaterial, MeshBasicMaterial>();
  POSTERS.forEach((name, i) => pictures.set(name, new MeshBasicMaterial({ map: posters[i], color: '#d8d8d8' })));
  pictures.set(SCREEN, new MeshBasicMaterial({ map: createScreenTexture() }));
  return { blocks, skins, pictures, sun, moon };
}
