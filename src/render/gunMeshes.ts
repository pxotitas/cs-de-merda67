import { Box3, Group, Mesh, type ShaderMaterial } from 'three';
import type { Placed } from '../net/protocol';
import { weaponGeometry } from './weaponMesh';

/** Um pouco maior que o real, pra dar pra ver no mato. */
const SCALE = 1.35;

/** Armas deitadas no chão do casual. */
export class GunMeshes {
  readonly group = new Group();
  private readonly shown = new Map<number, Mesh>();

  constructor(private readonly material: ShaderMaterial) {}

  update(guns: readonly Placed[]): void {
    const alive = new Set(guns.map(([id]) => id));
    for (const [id, mesh] of this.shown) {
      if (alive.has(id)) continue;
      mesh.removeFromParent();
      this.shown.delete(id);
    }
    for (const [id, weapon, x, y, z] of guns) {
      if (this.shown.has(id)) continue;
      const mesh = new Mesh(weaponGeometry(weapon), this.material);
      mesh.scale.setScalar(SCALE);
      mesh.rotation.set(0, id * 2.4, Math.PI / 2, 'YXZ');
      mesh.updateMatrixWorld();
      mesh.position.set(x, y - new Box3().setFromObject(mesh).min.y + 0.01, z);
      this.shown.set(id, mesh);
      this.group.add(mesh);
    }
  }
}
