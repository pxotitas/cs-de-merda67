import {
  Float32BufferAttribute,
  Group,
  Mesh,
  PlaneGeometry,
  type BufferGeometry,
  type Material,
} from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { GameMap } from '../map/types';
import { partsOf, type Piece } from '../pieces';
import { seeded } from '../pieces/geometry';
import { isCutout, type MaterialName } from './materials';

const SHADE_HEIGHT = 1.4;

/** Escurece perto da base e varia um pouco o tom de cada peça. */
function paint(geometry: BufferGeometry, baseY: number, tint: number, shaded: boolean): void {
  const pos = geometry.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = Math.min(1, Math.max(0, (pos.getY(i) - baseY) / SHADE_HEIGHT));
    colors.fill(tint * (shaded ? 0.68 + 0.32 * t : 1), i * 3, i * 3 + 3);
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
}

function groundMesh(material: Material): Mesh {
  const size = 240;
  const cells = 80;
  const geometry = new PlaneGeometry(size, size, cells, cells).rotateX(-Math.PI / 2);
  const uv = geometry.getAttribute('uv');
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * size, uv.getY(i) * size);
  const random = seeded(67);
  const colors = Array.from({ length: uv.count }, () => {
    const shade = 0.82 + random() * 0.18;
    return [shade, shade, shade * 0.95];
  }).flat();
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
  const mesh = new Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

/** Junta tudo que usa o mesmo material numa malha só: poucas draw calls. */
export function createMapMesh(map: GameMap, materials: Map<MaterialName, Material>): Group {
  const random = seeded(map.pieces.length);
  const batches = new Map<MaterialName, BufferGeometry[]>();
  const add = (piece: Piece) => {
    const tint = 0.93 + random() * 0.07;
    for (const { geometry, material } of partsOf(piece)) {
      const shaded = material !== 'lantern' && !isCutout(material) && piece.kind !== 'floor';
      paint(geometry, piece.at[1], material === 'lantern' ? 1 : tint, shaded);
      const batch = batches.get(material);
      if (batch) batch.push(geometry);
      else batches.set(material, [geometry]);
    }
  };
  map.pieces.forEach(add);
  map.scenery.forEach(add);

  const group = new Group();
  group.add(groundMesh(materials.get('grass_top')!));
  for (const [name, geometries] of batches) {
    const mesh = new Mesh(mergeGeometries(geometries), materials.get(name));
    mesh.castShadow = !isCutout(name) && name !== 'lantern';
    mesh.receiveShadow = name !== 'lantern';
    group.add(mesh);
    geometries.forEach((g) => g.dispose());
  }
  return group;
}
