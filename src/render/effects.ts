import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  InstancedMesh,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  MeshBasicMaterial,
  Vector3,
} from 'three';
import type { ShotEnd } from '../combat/events';

const TRACERS = 40;
const TRACER_TIME = 0.07;
const HOLES = 120;
const BITS = 160;
const BIT_TIME = 0.55;
const GRAVITY = 12;
const HIDDEN = new Matrix4().makeScale(0, 0, 0);
const DUST = ['#b8ab98', '#8f8474', '#d3c6b1'];
const BLOOD = ['#a8282c', '#7d1b20', '#c23a38'];

interface Bit {
  position: Vector3;
  velocity: Vector3;
  size: number;
  life: number;
}

/** Rastro, buraco de bala e pedacinhos. Tudo em quantidade fixa, reaproveitando os mais velhos. */
export class Effects {
  readonly group = new Group();
  private readonly line = new BufferGeometry();
  private readonly linePositions = new BufferAttribute(new Float32Array(TRACERS * 6), 3);
  private readonly lineColors = new BufferAttribute(new Float32Array(TRACERS * 8), 4);
  private readonly tracerLife = new Float32Array(TRACERS);
  private readonly holes = new InstancedMesh(new BoxGeometry(0.045, 0.045, 0.045), new MeshBasicMaterial({ color: '#2b2622' }), HOLES);
  private readonly chips = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial(), BITS);
  private readonly bits: Bit[] = Array.from({ length: BITS }, () => ({ position: new Vector3(), velocity: new Vector3(), size: 0, life: 0 }));
  private nextTracer = 0;
  private nextHole = 0;
  private nextBit = 0;
  private active = false;

  constructor() {
    this.line.setAttribute('position', this.linePositions);
    this.line.setAttribute('color', this.lineColors);
    const lines = new LineSegments(this.line, new LineBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false }));
    for (const mesh of [lines, this.holes, this.chips]) {
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
    this.clear();
  }

  clear(): void {
    for (let i = 0; i < HOLES; i++) this.holes.setMatrixAt(i, HIDDEN);
    for (let i = 0; i < BITS; i++) this.chips.setMatrixAt(i, HIDDEN);
    for (const bit of this.bits) bit.life = 0;
    this.tracerLife.fill(0);
    this.lineColors.array.fill(0);
    this.lineColors.needsUpdate = this.holes.instanceMatrix.needsUpdate = this.chips.instanceMatrix.needsUpdate = true;
  }

  shot(from: Vector3, ends: readonly ShotEnd[], melee: boolean): void {
    this.active = true;
    for (const end of ends) {
      const to = new Vector3(end.x, end.y, end.z);
      if (!melee) this.tracer(from, to);
      if (end.surface === 'air') continue;
      const back = from.clone().sub(to).normalize();
      if (end.surface === 'wall') this.hole(to);
      this.burst(to, back, end.surface === 'wall' ? DUST : BLOOD, ends.length > 1 ? 2 : 5);
    }
  }

  private tracer(from: Vector3, to: Vector3): void {
    const i = this.nextTracer++ % TRACERS;
    this.linePositions.setXYZ(i * 2, from.x, from.y, from.z);
    this.linePositions.setXYZ(i * 2 + 1, to.x, to.y, to.z);
    this.linePositions.needsUpdate = true;
    this.tracerLife[i] = TRACER_TIME;
  }

  private hole({ x, y, z }: Vector3): void {
    this.holes.setMatrixAt(this.nextHole++ % HOLES, new Matrix4().makeTranslation(x, y, z));
    this.holes.instanceMatrix.needsUpdate = true;
  }

  private burst(at: Vector3, back: Vector3, colors: readonly string[], count: number): void {
    const spread = () => (Math.random() - 0.5) * 2.6;
    for (let n = 0; n < count; n++) {
      const index = this.nextBit++ % BITS;
      const bit = this.bits[index];
      bit.position.copy(at).addScaledVector(back, 0.04);
      bit.velocity.copy(back).multiplyScalar(1.4 + Math.random() * 1.6).add(new Vector3(spread(), spread() * 0.5 + 1.2, spread()));
      bit.size = 0.025 + Math.random() * 0.035;
      bit.life = BIT_TIME * (0.6 + Math.random() * 0.4);
      this.chips.setColorAt(index, new Color(colors[n % colors.length]));
    }
    if (this.chips.instanceColor) this.chips.instanceColor.needsUpdate = true;
  }

  update(dt: number): void {
    if (!this.active) return;
    this.active = false;
    for (let i = 0; i < TRACERS; i++) {
      if (this.tracerLife[i] <= 0) continue;
      this.active = true;
      this.tracerLife[i] = Math.max(0, this.tracerLife[i] - dt);
      const alpha = this.tracerLife[i] / TRACER_TIME;
      this.lineColors.setXYZW(i * 2, 1, 0.86, 0.5, 0);
      this.lineColors.setXYZW(i * 2 + 1, 1, 0.9, 0.65, alpha * 0.8);
    }
    this.lineColors.needsUpdate = true;

    const matrix = new Matrix4();
    this.bits.forEach((bit, i) => {
      if (bit.life <= 0) return;
      this.active = true;
      bit.life -= dt;
      bit.velocity.y -= GRAVITY * dt;
      bit.position.addScaledVector(bit.velocity, dt);
      const size = bit.life > 0 ? bit.size : 0;
      this.chips.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(bit.position));
    });
    this.chips.instanceMatrix.needsUpdate = true;
  }
}
