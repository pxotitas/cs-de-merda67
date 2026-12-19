import { createFindNearestPolyResult, DEFAULT_QUERY_FILTER, findNearestPoly, findRandomPoint, getNodeByRef, type NavMesh, type Vec3 } from 'navcat';
import { floodFillNavMesh, generateSoloNavMesh } from 'navcat/blocks';
import { PLAYER } from '../sim/config';
import { NAVMESH } from './config';
import type { Triangles } from './geometry';

export interface NavData {
  mesh: NavMesh;
  /** Lugares sorteados por todo o mapa, pra rondar e se esconder. */
  spots: Vec3[];
}

/** Corta o mapa em áreas por onde dá pra andar, e apaga as que ninguém alcança saindo do spawn. */
export function buildNavData({ positions, indices }: Triangles, start: Vec3): NavData {
  const { cell, cellHeight, radius, climb, slope } = NAVMESH;
  const { navMesh: mesh } = generateSoloNavMesh(
    { positions, indices },
    {
      cellSize: cell,
      cellHeight,
      walkableRadiusWorld: radius,
      walkableRadiusVoxels: Math.ceil(radius / cell),
      walkableClimbWorld: climb,
      walkableClimbVoxels: Math.round(climb / cellHeight),
      walkableHeightWorld: PLAYER.height,
      walkableHeightVoxels: Math.ceil(PLAYER.height / cellHeight),
      walkableSlopeAngleDegrees: slope,
      borderSize: 0,
      minRegionArea: 8,
      mergeRegionArea: 20,
      maxSimplificationError: 1.1,
      maxEdgeLength: 60,
      maxVerticesPerPoly: 6,
      detailSampleDistance: cell * 6,
      detailSampleMaxError: cellHeight,
    },
  );
  const seed = findNearestPoly(createFindNearestPolyResult(), mesh, start, [1, 1, 1], DEFAULT_QUERY_FILTER);
  for (const ref of floodFillNavMesh(mesh, [seed.nodeRef]).unreachable) getNodeByRef(mesh, ref).flags = 0;
  const spots: Vec3[] = [];
  for (let i = 0; i < NAVMESH.spots; i++) {
    const found = findRandomPoint(mesh, DEFAULT_QUERY_FILTER, Math.random);
    if (found.success) spots.push(found.position);
  }
  return { mesh, spots };
}
