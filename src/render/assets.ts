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
import { ARRAY_TEXTURES, POSTERS, SCREEN, type PictureMaterial } from './materials';
import { createScreenTexture } from './screen';

const SIZE = 16;

export interface Assets {
  /** Todas as texturas de bloco numa só, pra desenhar o mapa sem trocar de textura. */
  blocks: DataArrayTexture;
  pictures: Map<PictureMaterial, MeshBasicMaterial>;
  treeSprites: Record<'tree' | 'palm', Texture>;
}

async function loadPixels(url: string): Promise<Uint8ClampedArray> {
  const image = new Image();
  image.src = url;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SIZE;
  const context = canvas.getContext('2d', { willReadFrequently: true })!;
  context.drawImage(image, 0, 0);
  return context.getImageData(0, 0, SIZE, SIZE).data;
}

async function loadBlocks(): Promise<DataArrayTexture> {
  const layers = await Promise.all(ARRAY_TEXTURES.map((name) => loadPixels(`/textures/${name}.png`)));
  const data = new Uint8Array(SIZE * SIZE * 4 * layers.length);
  layers.forEach((layer, i) => {
    // A placa de vídeo lê de baixo pra cima.
    for (let y = 0; y < SIZE; y++) {
      const row = layer.subarray(y * SIZE * 4, (y + 1) * SIZE * 4);
      data.set(row, (i * SIZE + (SIZE - 1 - y)) * SIZE * 4);
    }
  });
  const texture = new DataArrayTexture(data, SIZE, SIZE, layers.length);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.magFilter = NearestFilter;
  texture.minFilter = NearestMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 2;
  texture.needsUpdate = true;
  return texture;
}

export async function loadAssets(): Promise<Assets> {
  const loader = new TextureLoader();
  const load = async (url: string) => {
    const texture = await loader.loadAsync(url);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  };
  const [blocks, tree, palm, ...posters] = await Promise.all([
    loadBlocks(),
    load('/sprites/tree.png'),
    load('/sprites/palm.png'),
    ...POSTERS.map((name) => load(`/posters/${name}.jpg`)),
  ]);
  const pictures = new Map<PictureMaterial, MeshBasicMaterial>();
  POSTERS.forEach((name, i) => pictures.set(name, new MeshBasicMaterial({ map: posters[i], color: '#d8d8d8' })));
  pictures.set(SCREEN, new MeshBasicMaterial({ map: createScreenTexture() }));
  return { blocks, pictures, treeSprites: { tree, palm } };
}
