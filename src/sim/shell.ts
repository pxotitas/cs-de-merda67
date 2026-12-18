import type { Ray } from './hitscan';
import type { Collider } from './types';

/** Triângulos por folha da árvore. */
const LEAF = 6;

interface Node {
  box: Collider;
  from: number;
  to: number;
  left: Node | null;
  right: Node | null;
}

/** Entra na caixa antes de limit? */
function meets(c: Collider, r: Ray, limit: number): boolean {
  let near = 0;
  let far = limit;
  const x1 = (c.minX - r.x) / r.dx;
  const x2 = (c.maxX - r.x) / r.dx;
  // Direção zero dá infinito com o sinal certo, e NaN bem na borda, que as comparações ignoram.
  if (Math.min(x1, x2) > near) near = Math.min(x1, x2);
  if (Math.max(x1, x2) < far) far = Math.max(x1, x2);
  const y1 = (c.minY - r.y) / r.dy;
  const y2 = (c.maxY - r.y) / r.dy;
  if (Math.min(y1, y2) > near) near = Math.min(y1, y2);
  if (Math.max(y1, y2) < far) far = Math.max(y1, y2);
  const z1 = (c.minZ - r.z) / r.dz;
  const z2 = (c.maxZ - r.z) / r.dz;
  if (Math.min(z1, z2) > near) near = Math.min(z1, z2);
  if (Math.max(z1, z2) < far) far = Math.max(z1, z2);
  return near <= far + 1e-6;
}

/** O formato desenhado das peças, pra tiro parar onde o olho vê parede. Quem anda continua usando as caixas. */
export class Shell {
  private readonly order: Uint32Array;
  private readonly root: Node | null;

  /** Nove números por triângulo, já no lugar do mapa. */
  constructor(private readonly points: Float32Array) {
    const total = points.length / 9;
    this.order = Uint32Array.from({ length: total }, (_, i) => i);
    this.root = total > 0 ? this.split(0, total) : null;
  }

  private middle(triangle: number, axis: number): number {
    const p = triangle * 9 + axis;
    return this.points[p] + this.points[p + 3] + this.points[p + 6];
  }

  private split(from: number, to: number): Node {
    const low = [Infinity, Infinity, Infinity];
    const high = [-Infinity, -Infinity, -Infinity];
    for (let i = from; i < to; i++) {
      const start = this.order[i] * 9;
      for (let k = 0; k < 9; k++) {
        const value = this.points[start + k];
        if (value < low[k % 3]) low[k % 3] = value;
        if (value > high[k % 3]) high[k % 3] = value;
      }
    }
    const box = { minX: low[0], minY: low[1], minZ: low[2], maxX: high[0], maxY: high[1], maxZ: high[2] };
    if (to - from <= LEAF) return { box, from, to, left: null, right: null };
    const sizes = high.map((value, axis) => value - low[axis]);
    const axis = sizes.indexOf(Math.max(...sizes));
    this.order.subarray(from, to).sort((a, b) => this.middle(a, axis) - this.middle(b, axis));
    const half = (from + to) >> 1;
    return { box, from, to, left: this.split(from, half), right: this.split(half, to) };
  }

  /** Distância até o primeiro triângulo que segura tiro, ou limit. */
  trace(ray: Ray, limit: number): number {
    let nearest = limit;
    const stack = this.root ? [this.root] : [];
    for (let node = stack.pop(); node; node = stack.pop()) {
      if (!meets(node.box, ray, nearest)) continue;
      if (node.left && node.right) {
        stack.push(node.left, node.right);
        continue;
      }
      for (let i = node.from; i < node.to; i++) {
        nearest = Math.min(nearest, this.hit(this.order[i] * 9, ray));
      }
    }
    return nearest;
  }

  /** Möller-Trumbore, só no lado de fora da face, que é o que aparece na tela. */
  private hit(p: number, r: Ray): number {
    const v = this.points;
    const ax = v[p];
    const ay = v[p + 1];
    const az = v[p + 2];
    const e1x = v[p + 3] - ax;
    const e1y = v[p + 4] - ay;
    const e1z = v[p + 5] - az;
    const e2x = v[p + 6] - ax;
    const e2y = v[p + 7] - ay;
    const e2z = v[p + 8] - az;
    const px = r.dy * e2z - r.dz * e2y;
    const py = r.dz * e2x - r.dx * e2z;
    const pz = r.dx * e2y - r.dy * e2x;
    const det = e1x * px + e1y * py + e1z * pz;
    if (det < 1e-10) return Infinity;
    const sx = r.x - ax;
    const sy = r.y - ay;
    const sz = r.z - az;
    const u = (sx * px + sy * py + sz * pz) / det;
    if (u < -1e-5 || u > 1 + 1e-5) return Infinity;
    const qx = sy * e1z - sz * e1y;
    const qy = sz * e1x - sx * e1z;
    const qz = sx * e1y - sy * e1x;
    const w = (r.dx * qx + r.dy * qy + r.dz * qz) / det;
    if (w < -1e-5 || u + w > 1 + 1e-5) return Infinity;
    const t = (e2x * qx + e2y * qy + e2z * qz) / det;
    return t >= 0 ? t : Infinity;
  }
}
