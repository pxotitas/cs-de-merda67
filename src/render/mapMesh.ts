import { Float32BufferAttribute, Group, Mesh, PlaneGeometry, type BufferGeometry, type Material } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import type { GameMap } from '../map/types';
import { partsOf, type Piece } from '../pieces';
import { seeded } from '../pieces/geometry';
import { isCutout, isUnlit, POSTERS, type MaterialName, type Materials } from './materials';
import { paint } from './paint';

const POSTER_COUNT = 6;
const POSTER_SIZE = 1.4;

function groundMesh(material: Material): Mesh {
  const size = 280;
  const cells = 90;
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

/** Sorteia em quais paredes os quadros aparecem. Mesma semente, mesmos lugares. */
function pickPosters(map: GameMap, seed: number): Piece[] {
  const random = seeded(seed, map.posterSpots.length);
  return map.posterSpots
    .map((spot) => ({ spot, order: random() }))
    .sort((a, b) => a.order - b.order)
    .slice(0, POSTER_COUNT)
    .map(({ spot }, i) => ({
      ...spot,
      kind: 'picture',
      size: [POSTER_SIZE, POSTER_SIZE],
      image: POSTERS[i % POSTERS.length],
    }));
}

/** Junta tudo que usa o mesmo material numa malha só: poucas draw calls. */
export function createMapMesh(map: GameMap, materials: Materials, seed: number): Group {
  const random = seeded(map.pieces.length);
  const batches = new Map<MaterialName, BufferGeometry[]>();
  for (const piece of [...map.pieces, ...map.scenery, ...pickPosters(map, seed)]) {
    const tint = 0.93 + random() * 0.07;
    for (const { geometry, material } of partsOf(piece)) {
      const flat = isUnlit(material) || isCutout(material) || piece.kind === 'floor' || piece.kind === 'picture';
      paint(geometry, isUnlit(material) ? 1 : tint, flat ? null : piece.at[1]);
      const batch = batches.get(material);
      if (batch) batch.push(geometry);
      else batches.set(material, [geometry]);
    }
  }

  const group = new Group();
  if (map.ground) group.add(groundMesh(materials.get(map.ground)!));
  for (const [name, geometries] of batches) {
    const mesh = new Mesh(mergeGeometries(geometries), materials.get(name));
    mesh.castShadow = !isCutout(name) && !isUnlit(name);
    mesh.receiveShadow = !isUnlit(name);
    group.add(mesh);
    geometries.forEach((g) => g.dispose());
  }
  return group;
}

export function disposeMapMesh(group: Group): void {
  group.removeFromParent();
  for (const child of group.children) (child as Mesh).geometry.dispose();
}
