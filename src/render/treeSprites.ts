import { Float32BufferAttribute, Mesh, MeshBasicMaterial, PlaneGeometry, type BufferGeometry, type Texture } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Piece } from '../pieces';

type Tree = Extract<Piece, { kind: 'tree' | 'palm' }>;

/** Largura da imagem dividida pela altura, e quanto a copa passa da altura nominal. */
const SHAPE = {
  tree: { aspect: 0.8, stretch: 1.15 },
  palm: { aspect: 0.8, stretch: 1.15 },
};

/** Árvores de fora do muro: uma placa com PNG cada, virada pro centro do mapa. */
export function createTreeSprites(scenery: readonly Piece[], textures: Record<Tree['kind'], Texture>): Mesh[] {
  return (['tree', 'palm'] as const).flatMap((kind) => {
    const trees = scenery.filter((piece): piece is Tree => piece.kind === kind);
    if (trees.length === 0) return [];
    const { aspect, stretch } = SHAPE[kind];
    const quads = trees.map(({ at: [x, y, z], height = 5 }, i): BufferGeometry => {
      const h = height * stretch;
      const quad = new PlaneGeometry(h * aspect * (i % 2 ? 1 : -1), h);
      quad.translate(0, h / 2, 0).rotateY(Math.atan2(-x, -z)).translate(x, y, z);
      const shade = 0.86 + (i % 4) * 0.04;
      quad.setAttribute('color', new Float32BufferAttribute(new Float32Array(12).fill(shade), 3));
      return quad;
    });
    const material = new MeshBasicMaterial({ map: textures[kind], alphaTest: 0.5, vertexColors: true, side: 2 });
    return [new Mesh(mergeGeometries(quads), material)];
  });
}
