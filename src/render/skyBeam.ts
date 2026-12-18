import { AdditiveBlending, CylinderGeometry, Group, Mesh, MeshBasicMaterial, Vector3 } from 'three';

const LENGTH = 190;
const LIFE = 1.3;
const GROW = 0.07;
const UP = new Vector3(0, 1, 0);
/** Raio e força de cada camada, do miolo pra fora. */
const LAYERS = [[0.35, 1], [0.8, 0.5], [1.7, 0.22]] as const;
const COLORS = [['#fff6d8', '#ffb02e', '#ff5a1f'], ['#ffffff', '#c9b4ff', '#7f5cff']] as const;

/** Raio que desce do sol ou da lua até alguém. */
export class SkyBeam {
  readonly group = new Group();
  private readonly layers: Mesh<CylinderGeometry, MeshBasicMaterial>[];
  private left = 0;

  constructor() {
    this.layers = LAYERS.map(([radius]) => {
      const geometry = new CylinderGeometry(radius, radius, LENGTH, 8, 1, true).translate(0, LENGTH / 2, 0);
      return new Mesh(geometry, new MeshBasicMaterial({ blending: AdditiveBlending, transparent: true, depthWrite: false, fog: false }));
    });
    this.group.add(...this.layers);
    this.group.visible = false;
  }

  /** way: direção de onde o raio vem. */
  strike(body: number, at: Vector3, way: Vector3): void {
    this.group.position.copy(at);
    this.group.quaternion.setFromUnitVectors(UP, way);
    this.layers.forEach((layer, i) => layer.material.color.set(COLORS[body][i]));
    this.left = LIFE;
    this.group.visible = true;
  }

  clear(): void {
    this.left = 0;
    this.group.visible = false;
  }

  update(dt: number): void {
    if (this.left <= 0) return;
    this.left = Math.max(0, this.left - dt);
    const age = LIFE - this.left;
    const strength = Math.min(1, age / GROW) * Math.min(1, this.left / 0.5);
    this.layers.forEach((layer, i) => {
      const width = strength * (1 + 0.22 * Math.sin(age * 70 + i * 2));
      layer.scale.set(width, 1, width);
      layer.material.opacity = LAYERS[i][1] * strength;
    });
    this.group.visible = this.left > 0;
  }
}
