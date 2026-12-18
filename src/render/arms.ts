import { Vector3, type BufferGeometry } from 'three';
import { chamferBox, lathe, projectUv } from '../pieces/geometry';
import { Mesher } from './mesher';
import type { Dress } from './weaponParts';

const PIXELS = 7;

/** Braço direito de mão fechada, apontando pra frente (-z), com a palma na origem. */
function armParts(): Dress[] {
  const tube = (profile: readonly (readonly [number, number])[]) => lathe(profile, 7).rotateX(Math.PI / 2).translate(0, 0, 0.06);
  const fingers = [0.03, 0.006, -0.018, -0.042].map((y, i) =>
    chamferBox(0.085 - i * 0.004, 0.021, 0.034, 0.006).translate(-0.006, y - 0.01, -0.052 + i * 0.004),
  );
  return [
    ['camo', 0.95, tube([[0.062, 0.1], [0.072, 0.3], [0.085, 0.7]]), tube([[0.068, 0.085], [0.068, 0.125]])],
    ['skin', 0.95, tube([[0.036, 0.03], [0.044, 0.12]]), ...fingers],
    [
      'glove',
      1.15,
      tube([[0.042, 0], [0.044, 0.05]]),
      chamferBox(0.082, 0.09, 0.085, 0.015).translate(0.004, -0.052, 0.005),
      chamferBox(0.026, 0.028, 0.07, 0.009).rotateY(-0.25).translate(-0.04, 0.026, -0.012),
    ],
  ];
}

export function createArmGeometry(): BufferGeometry {
  const mesher = new Mesher({ sun: new Vector3(0.3, 0.8, 0.5).normalize() });
  for (const [material, tint, ...geometries] of armParts()) {
    for (const geometry of geometries) {
      geometry.computeVertexNormals();
      mesher.add({ geometry: projectUv(geometry, PIXELS), material }, { tint, shadeFrom: null });
    }
  }
  return mesher.build()[0].geometry;
}
