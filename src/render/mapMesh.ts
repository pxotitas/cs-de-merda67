import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  PlaneGeometry,
  Vector3,
  type Object3D,
  type ShaderMaterial,
} from 'three';
import type { GameMap } from '../map/types';
import { isFixed } from '../map/breaks';
import { pickPosters } from '../map/posters';
import { partsOf, type Piece } from '../pieces';
import { projectUv, seeded } from '../pieces/geometry';
import type { Part } from '../pieces/types';
import type { Assets } from './assets';
import { HiddenFaces } from './hiddenFaces';
import { isCutout, layerOf, type PictureMaterial } from './materials';
import { Mesher, type MeshChunk, type PartStyle } from './mesher';
import { SUN_DIRECTION } from './sun';

const CHUNK = 14;
const GROUND_CELL = 4;
/** Fora do muro: pedaços grandes, porque quase sempre estão tampados. */
const OUTER_CHUNK = 90;
/** A curva da pista passa um pouco do ponto mais alto do traçado. */
const ROAD_OVERSHOOT = 1.5;
const OUTER_CELL = 20;
const OUTER_REACH = 160;

export interface MapMesh {
  group: Group;
  /** Parte do grupo que faz sombra. */
  casters: Group;
  /** Faces que ninguém vê mas que seguram o sol, como o lado de fora do muro. */
  unseen: BufferGeometry;
  screens: Vector3[];
  /** Os quadros sorteados: a imagem de cada um e a malha dela. */
  posters: { meshes: Mesh[]; images: PictureMaterial[] };
  chunks: Mesh[];
}

export interface MapMaterials {
  solid: ShaderMaterial;
  cutout: ShaderMaterial;
  /** Sem sombra, pro terreno de fora do muro. */
  outer: ShaderMaterial;
}

/** Chão em ladrilhos de poucos metros, com o tom variando de um pro outro. */
function groundParts(map: GameMap): { part: Part; tint: number }[] {
  if (!map.ground) return [];
  const random = seeded(67);
  const parts = [];
  const [reachX, reachZ] = map.halfSize.map((half) => Math.ceil((half + 1) / GROUND_CELL) * GROUND_CELL);
  for (let x = -reachX; x < reachX; x += GROUND_CELL) {
    for (let z = -reachZ; z < reachZ; z += GROUND_CELL) {
      const tile = new PlaneGeometry(GROUND_CELL, GROUND_CELL).rotateX(-Math.PI / 2).toNonIndexed();
      projectUv(tile).translate(x + GROUND_CELL / 2, 0, z + GROUND_CELL / 2);
      parts.push({ part: { geometry: tile, material: map.ground }, tint: 0.88 + random() * 0.06 });
    }
  }
  return parts;
}

/** Terreno em volta do muro, até sumir na neblina. */
function outerGround(map: GameMap): Part[] {
  if (!map.ground) return [];
  const parts: Part[] = [];
  const [insideX, insideZ] = map.halfSize;
  for (let x = -OUTER_REACH; x < OUTER_REACH; x += OUTER_CELL) {
    for (let z = -OUTER_REACH; z < OUTER_REACH; z += OUTER_CELL) {
      const covered = Math.max(Math.abs(x), Math.abs(x + OUTER_CELL)) <= insideX && Math.max(Math.abs(z), Math.abs(z + OUTER_CELL)) <= insideZ;
      if (covered) continue;
      const tile = projectUv(new PlaneGeometry(OUTER_CELL, OUTER_CELL).rotateX(-Math.PI / 2).toNonIndexed());
      parts.push({ geometry: tile.translate(x + OUTER_CELL / 2, -0.03, z + OUTER_CELL / 2), material: map.ground });
    }
  }
  return parts;
}

function toMeshes(chunks: MeshChunk[], material: ShaderMaterial): Mesh[] {
  return chunks.map(({ geometry, center }) => {
    const mesh = new Mesh(geometry, material);
    // Com a malha no próprio centro, o Three ordena da mais perto pra mais longe.
    mesh.position.set(...center);
    mesh.matrixAutoUpdate = false;
    mesh.updateMatrix();
    return mesh;
  });
}

function groupOf(objects: Object3D[]): Group {
  const group = new Group();
  for (const object of objects) group.add(object);
  return group;
}

/** Face virada pra fora de tudo onde o jogador pode estar: ninguém nunca vê. */
function facesAway(map: GameMap) {
  const [x, z] = map.halfSize;
  const roads = map.pieces.flatMap((p) => (p.kind === 'track' ? p.plan.points.map(([, , y = 0]) => y * ROAD_OVERSHOOT) : []));
  const top = Math.max(...map.spawns.map((s) => s.y), ...roads) + 14;
  const bottom = map.ground ? 0 : map.voidY;
  return (p: readonly number[], n: readonly number[]) =>
    (n[0] > 0 ? x : -x) * n[0] + (n[1] > 0 ? top : bottom) * n[1] + (n[2] > 0 ? z : -z) * n[2] <
    p[0] * n[0] + p[1] * n[1] + p[2] * n[2];
}

export function createMapMesh(map: GameMap, assets: Assets, materials: MapMaterials, seed: number): MapMesh {
  const random = seeded(map.pieces.length);
  const fixed = map.pieces.filter(isFixed);
  const hidden = new HiddenFaces(fixed, map.ground !== null);
  const away = facesAway(map);
  const skip: ConstructorParameters<typeof Mesher>[0]['skip'] = (a, b, c, n) => away(a, n) || hidden.isHidden(a, b, c, n);
  const rejects: number[] = [];
  const solid = new Mesher({ sun: SUN_DIRECTION, chunk: CHUNK, skip, rejects });
  const cutout = new Mesher({ sun: SUN_DIRECTION, chunk: CHUNK * 2 });
  const outer = new Mesher({ sun: SUN_DIRECTION, chunk: OUTER_CHUNK, skip: (a, _b, _c, n) => away(a, n) });
  const pictures: { geometry: BufferGeometry; image: PictureMaterial; poster: boolean }[] = [];
  const posters = pickPosters(map, seed);

  for (const { part, tint } of groundParts(map)) solid.add(part, { tint, shadeFrom: null });
  for (const part of outerGround(map)) outer.add(part, { tint: 0.9, shadeFrom: null });

  const addPiece = (piece: Piece, near: boolean) => {
    const style: PartStyle = {
      tint: 0.93 + random() * 0.07,
      shadeFrom: piece.kind === 'floor' || piece.kind === 'picture' ? null : piece.at[1],
    };
    for (const part of partsOf(piece)) {
      if (layerOf(part.material) === undefined) {
        pictures.push({ geometry: part.geometry, image: part.material as PictureMaterial, poster: (posters as Piece[]).includes(piece) });
      } else if (isCutout(part.material)) cutout.add(part, { ...style, shadeFrom: null });
      else (near ? solid : outer).add(part, style);
    }
  };
  for (const piece of [...fixed, ...posters]) addPiece(piece, true);
  for (const piece of map.scenery) addPiece(piece, map.ground === null);

  const solids = toMeshes(solid.build(), materials.solid);
  const cutouts = toMeshes(cutout.build(), materials.cutout);
  const outers = toMeshes(outer.build(), materials.outer);
  const casters = groupOf(solids);
  const images = pictures.map(({ geometry, image }) => new Mesh(geometry, assets.pictures.get(image)));
  const group = groupOf([
    casters,
    ...cutouts,
    ...outers,
    ...images,
  ]);
  const screens = map.pieces
    .filter((piece) => piece.kind === 'picture')
    .map((piece) => new Vector3(...piece.at));
  const unseen = new BufferGeometry().setAttribute('position', new Float32BufferAttribute(rejects, 3));
  const hung = images.filter((_, i) => pictures[i].poster);
  return { group, casters, unseen, screens, posters: { meshes: hung, images: posters.map(({ image }) => image) }, chunks: [...solids, ...cutouts, ...outers] };
}

export function disposeMapMesh({ group, unseen }: MapMesh): void {
  unseen.dispose();
  group.removeFromParent();
  group.traverse((object) => {
    if (object instanceof Mesh) object.geometry.dispose();
  });
}
