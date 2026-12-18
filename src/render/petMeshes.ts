import { Group, Mesh, type ShaderMaterial } from 'three';
import type { PackedPet } from '../combat/pets';
import { fishGeometry } from './fish';

/** Quanto do caminho até a posição nova anda por segundo. */
const CHASE = 14;
/** Metros por passo. */
const STRIDE = 0.22;
const STILL = 0.25;
const WADDLE = 0.16;
const FULL_TURN = Math.PI * 2;

interface Shown {
  mesh: Mesh;
  kind: number;
  walked: number;
}

/** Peixes de tênis, rebolando em passinhos. */
export class PetMeshes {
  readonly group = new Group();
  private readonly shown = new Map<number, Shown>();

  constructor(private readonly material: ShaderMaterial) {}

  clear(): void {
    this.group.clear();
    this.shown.clear();
  }

  update(pets: readonly PackedPet[], dt: number, seconds: number): void {
    const present = new Set(pets.map(([id]) => id));
    for (const [id, { mesh }] of this.shown) {
      if (present.has(id)) continue;
      mesh.removeFromParent();
      this.shown.delete(id);
    }
    const ease = 1 - Math.exp(-CHASE * dt);
    for (const [id, kind, x, y, z, yaw] of pets) {
      let pet = this.shown.get(id);
      if (!pet) {
        const mesh = new Mesh(fishGeometry(kind, 0), this.material);
        mesh.position.set(x, y, z);
        mesh.rotation.set(0, yaw, 0, 'YXZ');
        pet = { mesh, kind, walked: 0 };
        this.shown.set(id, pet);
        this.group.add(mesh);
      }
      const { position, rotation } = pet.mesh;
      const [fromX, fromZ] = [position.x, position.z];
      position.set(position.x + (x - position.x) * ease, position.y + (y - position.y) * ease, position.z + (z - position.z) * ease);
      const turn = ((yaw - rotation.y + Math.PI) % FULL_TURN + FULL_TURN) % FULL_TURN - Math.PI;
      rotation.y += turn * ease;
      const moved = Math.hypot(position.x - fromX, position.z - fromZ);
      const moving = dt > 0 && moved / dt > STILL;
      pet.walked += moved;
      const step = Math.floor(pet.walked / STRIDE) % 2;
      pet.mesh.geometry = fishGeometry(kind, moving ? 1 + step : 0);
      rotation.z = moving ? (step ? WADDLE : -WADDLE) : 0;
      rotation.x = moving ? 0 : Math.sin(seconds * 2 + id) * 0.04;
    }
  }
}
