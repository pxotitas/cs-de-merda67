import { BoxGeometry, type BufferGeometry } from 'three';
import { chamferBox, convex, lathe } from '../pieces/geometry';
import type { SolidMaterial } from './materials';

export type Dress = [material: SolidMaterial, tint: number, ...geometries: BufferGeometry[]];

/** Caixa pelo centro. tilt gira em volta do eixo x, positivo levanta a frente. */
export function bar(w: number, h: number, d: number, x: number, y: number, z: number, tilt = 0): BufferGeometry {
  return new BoxGeometry(w, h, d).toNonIndexed().rotateX(tilt).translate(x, y, z);
}

/** Caixa de quinas cortadas, pelo centro. */
export function body(w: number, h: number, d: number, x: number, y: number, z: number): BufferGeometry {
  return chamferBox(w, h, d, 0.04).translate(x, y - h / 2, z);
}

/** Cano: tubo ao longo de z, da boca (from) até trás (to). */
export function tube(radius: number, from: number, to: number, y: number, x = 0): BufferGeometry {
  return lathe([[radius, 0], [radius, to - from]], 7).rotateX(Math.PI / 2).translate(x, y, from);
}

/** Perfil recortado de lado: pontos [z, y] formando um polígono convexo, com espessura w. */
export function plate(w: number, points: readonly (readonly [z: number, y: number])[], x = 0): BufferGeometry {
  return convex([-w / 2, w / 2].flatMap((side) => points.map(([z, y]): [number, number, number] => [x + side, y, z])));
}

/** Punho inclinado, com o topo em y = 0,02. */
export function grip(w = 0.036): BufferGeometry {
  return plate(w, [[-0.022, 0.02], [0.03, 0.02], [0.052, -0.1], [0.008, -0.105]]);
}

/** Guarda do gatilho: três ripas em volta do dedo. */
export function trigger(z = -0.05): BufferGeometry[] {
  return [bar(0.012, 0.006, 0.07, 0, -0.035, z), bar(0.012, 0.045, 0.006, 0, -0.012, z - 0.034), bar(0.008, 0.026, 0.008, 0, -0.008, z + 0.008, 0.3)];
}
