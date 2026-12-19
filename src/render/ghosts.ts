import { BufferAttribute, Color, Group, Mesh, MeshBasicMaterial, Vector3, type BufferGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { chamferBox, lathe } from '../pieces/geometry';

const MOST = 8;
const RISE = { wait: 0.9, time: 2.6, height: 2.7, sway: 0.16, opacity: 0.8 };

function tinted(geometry: BufferGeometry, color: string): BufferGeometry {
  const { r, g, b } = new Color(color);
  const plain = geometry.index ? geometry.toNonIndexed() : geometry;
  const count = plain.getAttribute('position').count;
  plain.setAttribute('color', new BufferAttribute(new Float32Array(Array.from({ length: count }, () => [r, g, b]).flat()), 3));
  for (const name of Object.keys(plain.attributes)) if (name !== 'position' && name !== 'color') plain.deleteAttribute(name);
  return plain;
}

/** Alminha de ovelha: lençol, orelha, olho e auréola. */
const model = () => mergeGeometries([
  tinted(lathe([[0.2, 0], [0.16, 0.1], [0.17, 0.3], [0.13, 0.44], [0.03, 0.5]], 8), '#f4f8ff'),
  ...[-1, 1].flatMap((side) => [
    tinted(chamferBox(0.16, 0.06, 0.08, 0.02, side * 0.2, 0.33), '#dfe8f7'),
    tinted(chamferBox(0.04, 0.07, 0.03, 0.005, side * 0.06, 0.28, -0.15), '#2b2f45'),
  ]),
  tinted(lathe([[0.15, 0.6], [0.15, 0.625], [0.11, 0.625], [0.11, 0.6], [0.15, 0.6]], 12), '#ffd94a'),
]);

interface Ghost {
  mesh: Mesh<BufferGeometry, MeshBasicMaterial>;
  from: Vector3;
  age: number;
}

/** Quem morre deixa a alma subir. Quantidade fixa, e a mais velha cede o lugar. */
export class Ghosts {
  readonly group = new Group();
  private readonly ghosts: Ghost[];
  private next = 0;

  constructor() {
    const geometry = model();
    this.ghosts = Array.from({ length: MOST }, () => {
      const mesh = new Mesh(geometry, new MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
      mesh.visible = false;
      this.group.add(mesh);
      return { mesh, from: new Vector3(), age: Infinity };
    });
  }

  clear(): void {
    for (const ghost of this.ghosts) ghost.age = Infinity;
  }

  raise(at: { x: number; y: number; z: number }): void {
    const ghost = this.ghosts[this.next++ % MOST];
    ghost.from.set(at.x, at.y, at.z);
    ghost.age = -RISE.wait;
  }

  update(dt: number, eye: Vector3): void {
    for (const ghost of this.ghosts) {
      ghost.age += dt;
      const { mesh, age, from } = ghost;
      const share = age / RISE.time;
      mesh.visible = share > 0 && share < 1;
      if (!mesh.visible) continue;
      mesh.position.set(from.x + Math.sin(age * 3.2) * RISE.sway, from.y + 0.2 + share ** 1.3 * RISE.height, from.z + Math.cos(age * 2.6) * RISE.sway);
      mesh.rotation.set(0, Math.atan2(mesh.position.x - eye.x, mesh.position.z - eye.z), Math.sin(age * 3.2) * 0.15);
      mesh.scale.setScalar(Math.min(1, share * 6));
      mesh.material.opacity = RISE.opacity * Math.min(1, (1 - share) * 2.5);
    }
  }
}
