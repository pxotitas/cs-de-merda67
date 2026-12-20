import { Quaternion, Vector3, type Object3D } from 'three';

const DOWN = new Vector3(0, -1, 0);
/** Esticado de todo treme quando o alvo mexe, então sempre sobra uma dobrinha. */
const FULL = 0.995;

/** Ângulo de dentro de um triângulo, do lado oposto a `opposite`. */
const corner = (a: number, b: number, opposite: number) => Math.acos(Math.max(-1, Math.min(1, (a * a + b * b - opposite * opposite) / (2 * a * b))));

/**
 * Perna de dois ossos: leva a sola até `forward` metros à frente e `down` abaixo do quadril.
 * Devolve quanto girar a coxa e a canela. O joelho dobra sempre pra frente.
 */
export function bendLeg(thigh: number, shin: number, forward: number, down: number): { thigh: number; shin: number } {
  const length = Math.min((thigh + shin) * FULL, Math.max(Math.abs(thigh - shin) + 0.02, Math.hypot(forward, down)));
  return { thigh: Math.atan2(forward, down) + corner(thigh, length, shin), shin: corner(thigh, shin, length) - Math.PI };
}

/** Braço de dois ossos: leva a mão até `target`, com o cotovelo caindo pro lado de `elbow`. */
export function bendArm(upper: Object3D, fore: Object3D, upperLength: number, foreLength: number, target: Vector3, elbow: Vector3): void {
  const way = target.clone().sub(upper.position);
  const wanted = way.length();
  const reach = (upperLength + foreLength) * FULL;
  const length = Math.max(0.12, Math.min(reach, wanted));
  way.normalize();
  // Só a parte do cotovelo que é de lado em relação ao braço.
  const out = elbow.clone().addScaledVector(way, -elbow.dot(way)).normalize();
  const open = corner(upperLength, length, foreLength);
  const joint = way.clone().multiplyScalar(Math.cos(open) * upperLength).addScaledVector(out, Math.sin(open) * upperLength);
  const hand = way.clone().multiplyScalar(length);
  upper.scale.y = Math.max(1, wanted / reach);
  upper.quaternion.setFromUnitVectors(DOWN, joint.clone().normalize());
  const turned = new Quaternion().setFromUnitVectors(DOWN, hand.sub(joint).normalize());
  fore.quaternion.copy(upper.quaternion).invert().multiply(turned);
}
