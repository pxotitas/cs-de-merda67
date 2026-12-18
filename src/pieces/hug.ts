import type { BufferGeometry } from 'three';
import type { Collider } from '../sim/types';

type Corner = readonly [number, number, number];

/** Recorta um polígono entre dois planos do mesmo eixo. */
function slab(shape: readonly Corner[], axis: 1 | 2, low: number, high: number): Corner[] {
  let out = [...shape];
  for (const [side, limit] of [[1, low], [-1, high]] as const) {
    out = out.flatMap((a, i) => {
      const b = out[(i + 1) % out.length];
      const from = side * (a[axis] - limit);
      const to = side * (b[axis] - limit);
      const kept = from >= 0 ? [a] : [];
      if (from * to >= 0) return kept;
      const t = from / (from - to);
      return [...kept, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t] as const];
    });
  }
  return out;
}

/** Caixas que acompanham uma forma sem buracos, fatiada na altura e no comprimento. Menos parede no ar que uma caixa só. */
export function hug(geometry: BufferGeometry, layers: number, strips: number): Collider[] {
  const position = geometry.getAttribute('position');
  const corner = (i: number): Corner => [position.getX(i), position.getY(i), position.getZ(i)];
  const triangles = Array.from({ length: position.count / 3 }, (_, i) => [corner(i * 3), corner(i * 3 + 1), corner(i * 3 + 2)]);
  const range = (points: readonly Corner[], axis: 0 | 1 | 2) => [Math.min(...points.map((p) => p[axis])), Math.max(...points.map((p) => p[axis]))] as const;
  const top = range(triangles.flat(), 1)[1];
  return Array.from({ length: layers }, (_, layer) => {
    const [low, high] = [(top * layer) / layers, (top * (layer + 1)) / layers];
    const cuts = triangles.map((shape) => slab(shape, 1, low, high)).filter((shape) => shape.length > 0);
    const [back, front] = range(cuts.flat(), 2);
    return Array.from({ length: strips }, (_, i): Collider => {
      const [minZ, maxZ] = [back + ((front - back) * i) / strips, back + ((front - back) * (i + 1)) / strips];
      // O meio da fatia: pela ponta dela, a caixa passaria da forma.
      const middle = cuts.flatMap((shape) => slab(shape, 2, minZ + (maxZ - minZ) * 0.25, maxZ - (maxZ - minZ) * 0.25));
      const [minX, maxX] = range(middle, 0);
      return { minX, maxX, minY: low, maxY: high, minZ, maxZ };
    });
  }).flat();
}
