import type { Collider } from '../sim/types';

export interface Triangles {
  positions: number[];
  indices: number[];
}

/** Cantos na ordem: oeste-norte, leste-norte, leste-sul e oeste-sul, embaixo e depois em cima. */
const FACES = [
  [0, 1, 2], [0, 2, 3],
  [4, 6, 5], [4, 7, 6],
  [0, 5, 1], [0, 4, 5],
  [1, 6, 2], [1, 5, 6],
  [2, 7, 3], [2, 6, 7],
  [3, 4, 0], [3, 7, 4],
];
const HIGH_CORNERS = { north: [0, 1], east: [1, 2], south: [2, 3], west: [3, 0] };

/** As caixas do mapa como triângulos, cortadas no limite da área jogável. */
export function trianglesOf(boxes: readonly Collider[], [halfX, halfZ]: readonly [number, number]): Triangles {
  const out: Triangles = { positions: [], indices: [] };
  for (const box of boxes) {
    const minX = Math.max(box.minX, -halfX);
    const maxX = Math.min(box.maxX, halfX);
    const minZ = Math.max(box.minZ, -halfZ);
    const maxZ = Math.min(box.maxZ, halfZ);
    if (minX >= maxX || minZ >= maxZ) continue;
    const first = out.positions.length / 3;
    const corners = [[minX, minZ], [maxX, minZ], [maxX, maxZ], [minX, maxZ]];
    for (const [x, z] of corners) out.positions.push(x, box.minY, z);
    corners.forEach(([x, z], i) => {
      const low = box.uphill && !HIGH_CORNERS[box.uphill].includes(i);
      out.positions.push(x, low ? box.minY : box.maxY, z);
    });
    for (const face of FACES) out.indices.push(...face.map((corner) => first + corner));
  }
  return out;
}
