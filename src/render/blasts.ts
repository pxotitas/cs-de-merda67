import { BoxGeometry, Color, DoubleSide, Group, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3 } from 'three';
import type { Stuff } from '../map/breaks';
import type { BlastEffect } from '../sim/weapons';

const CUBES = 220;
const SMOKE_CUBES = 180;
const SMOKE_PER_CLOUD = 34;
const SMOKE_TIME = 12;
const SMOKE_RADIUS = 2.7;
const NIGHT_SMOKE = new Color('#4a5478');
const HIDDEN = new Matrix4().makeScale(0, 0, 0);
const COLORS: Record<BlastEffect, readonly string[]> = {
  blast: ['#fff3b0', '#ffc531', '#ff8a1f', '#e2431b', '#4a423d', '#2b2725'],
  flash: ['#ffffff', '#fffbe0'],
  smoke: ['#d8d4cc'],
  spring: ['#ff5fa2', '#5fd0ff', '#ffe21a', '#7dff6a'],
  arrow: ['#c9a36a'],
  plasma: ['#7dffd8', '#3fe0ff', '#e6fff8'],
  crumble: ['#b98a56', '#8a5a33'],
  splash: ['#8fdcf0', '#d9f2fa', '#ff8a1f', '#f4f1ea'],
  gust: ['#ffffff', '#e8e2d2', '#cfc6b0'],
  pull: ['#1b1030', '#4a2a86', '#9a63ff', '#ffffff'],
  warp: ['#ff9a3c', '#3cc8ff', '#ffffff'],
};
/** Cacos da cor do que quebrou. */
const SHARDS: Record<Stuff, readonly string[]> = {
  madeira: ['#b98a56', '#8a5a33', '#6e4526'],
  vidro: ['#d9f2fa', '#a9d8e8', '#ffffff'],
  barro: ['#c4693f', '#a5502d', '#dd8a5c'],
  plástico: ['#ffd21f', '#e0ac10', '#fff0a0'],
  neve: ['#ffffff', '#e4f0fa', '#c6dcee'],
  abóbora: ['#f08a1d', '#c9650f', '#ffd27a'],
  metal: ['#9aa0aa', '#6d727c', '#d4d8de'],
  concreto: ['#b5aea2', '#8f887c', '#d6d0c4'],
};
const COUNT: Record<BlastEffect, number> = { blast: 46, flash: 18, smoke: 6, spring: 26, arrow: 4, plasma: 8, crumble: 16, splash: 20, gust: 34, pull: 40, warp: 24 };

/** Pedacinho, em vez de bola de fogo. */
const SMALL = new Set<BlastEffect>(['crumble', 'splash', 'gust', 'pull', 'warp']);
/** O resto voa a 11. */
const SPEED: Partial<Record<BlastEffect, number>> = { arrow: 2, plasma: 6, crumble: 6, splash: 7, gust: 26, pull: 4, warp: 5 };

interface Cube {
  at: Vector3;
  velocity: Vector3;
  size: number;
  life: number;
  total: number;
}

interface Cloud {
  at: Vector3;
  age: number;
}

/** Explosões e fumaça em cubos, com quantidade fixa pra nunca travar. */
export class Blasts {
  readonly group = new Group();
  private readonly cubes: Cube[] = Array.from({ length: CUBES }, () => ({ at: new Vector3(), velocity: new Vector3(), size: 0, life: 0, total: 1 }));
  private readonly fire = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial(), CUBES);
  // Dos dois lados, pra quem está dentro da nuvem não ver através dela.
  private readonly smoke = new InstancedMesh(new BoxGeometry(1, 1, 1), new MeshBasicMaterial({ side: DoubleSide }), SMOKE_CUBES);
  private clouds: Cloud[] = [];
  private next = 0;
  private burning = false;

  constructor() {
    for (const mesh of [this.fire, this.smoke]) {
      mesh.frustumCulled = false;
      this.group.add(mesh);
    }
    for (let i = 0; i < SMOKE_CUBES; i++) this.smoke.setColorAt(i, new Color().setScalar(0.42 + ((i * 7) % 10) * 0.022));
    this.clear();
  }

  clear(): void {
    this.clouds = [];
    for (const cube of this.cubes) cube.life = 0;
    for (let i = 0; i < CUBES; i++) this.fire.setMatrixAt(i, HIDDEN);
    for (let i = 0; i < SMOKE_CUBES; i++) this.smoke.setMatrixAt(i, HIDDEN);
    this.fire.instanceMatrix.needsUpdate = this.smoke.instanceMatrix.needsUpdate = true;
    this.smoke.visible = false;
  }

  /** size: cacos maiores e mais rápidos, pra queda que merece. */
  burst(effect: BlastEffect, at: Vector3, radius: number, stuff?: Stuff, size = 1): void {
    this.burning = true;
    const colors = stuff ? SHARDS[stuff] : COLORS[effect];
    const big = (effect === 'blast' ? radius / 4 : 0.5) * size;
    for (let n = 0; n < COUNT[effect]; n++) {
      const index = this.next++ % CUBES;
      const cube = this.cubes[index];
      const way = new Vector3(Math.random() - 0.5, Math.random() - 0.35, Math.random() - 0.5).normalize();
      cube.at.copy(at).addScaledVector(way, Math.random() * 0.4 * big);
      cube.velocity.copy(way).multiplyScalar((SPEED[effect] ?? 11) * big * (0.35 + Math.random()));
      cube.size = (effect === 'arrow' ? 0.08 : effect === 'plasma' ? 0.2 : SMALL.has(effect) ? 0.16 : 0.28 + Math.random() * 0.75) * big;
      cube.life = cube.total = 0.28 + Math.random() * 0.5;
      this.fire.setColorAt(index, new Color(colors[Math.floor(Math.random() * colors.length)]));
    }
    if (this.fire.instanceColor) this.fire.instanceColor.needsUpdate = true;
    if (effect === 'smoke') {
      this.clouds.push({ at: at.clone(), age: 0 });
      if (this.clouds.length * SMOKE_PER_CLOUD > SMOKE_CUBES) this.clouds.shift();
    }
  }

  /** De 0 a 1: quanto a câmera está enfiada na fumaça. */
  thickness(camera: Vector3): number {
    return Math.max(0, ...this.clouds.map(({ at, age }) => Math.min(1, (SMOKE_RADIUS * spreadOf(age) - camera.distanceTo(at.clone().setY(at.y + 1.1))) / 0.6)));
  }

  /** 0 é dia, 1 é noite: a fumaça não brilha no escuro. */
  setNight(night: number): void {
    this.smoke.material.color.set('#ffffff').lerp(NIGHT_SMOKE, night);
  }

  update(dt: number): void {
    if (this.burning) this.updateFire(dt);
    if (this.clouds.length > 0 || this.smoke.visible) this.updateSmoke(dt);
  }

  private updateFire(dt: number): void {
    this.burning = false;
    const matrix = new Matrix4();
    this.cubes.forEach((cube, i) => {
      if (cube.life <= 0) return;
      this.burning = true;
      cube.life -= dt;
      cube.velocity.multiplyScalar(Math.exp(-4.5 * dt));
      cube.at.addScaledVector(cube.velocity, dt);
      const size = cube.size * Math.max(0, cube.life / cube.total) ** 0.6;
      this.fire.setMatrixAt(i, matrix.makeScale(size, size, size).setPosition(cube.at));
    });
    this.fire.instanceMatrix.needsUpdate = true;
  }

  private updateSmoke(dt: number): void {
    for (const cloud of this.clouds) cloud.age += dt;
    this.clouds = this.clouds.filter(({ age }) => age < SMOKE_TIME);
    this.smoke.visible = this.clouds.length > 0;
    const matrix = new Matrix4();
    const turn = new Quaternion();
    for (let i = 0; i < SMOKE_CUBES; i++) {
      const cloud = this.clouds[Math.floor(i / SMOKE_PER_CLOUD)];
      if (!cloud) {
        this.smoke.setMatrixAt(i, HIDDEN);
        continue;
      }
      // Espiral de Fibonacci: cubos espalhados por igual dentro da bola.
      const k = i % SMOKE_PER_CLOUD;
      const height = 1 - (2 * (k + 0.5)) / SMOKE_PER_CLOUD;
      const angle = k * 2.39996 + cloud.age * 0.12;
      const reach = SMOKE_RADIUS * spreadOf(cloud.age) * (k % 3 === 0 ? 0.45 : 0.8);
      const flat = Math.sqrt(1 - height * height) * reach;
      const at = new Vector3(cloud.at.x + Math.cos(angle) * flat, Math.max(cloud.at.y + 0.2, cloud.at.y + 1.1 + height * reach * 0.8), cloud.at.z + Math.sin(angle) * flat);
      const size = 1.75 * spreadOf(cloud.age) * (1 + 0.08 * Math.sin(cloud.age * 1.3 + k));
      this.smoke.setMatrixAt(i, matrix.compose(at, turn.setFromAxisAngle(UP, k * 0.7), new Vector3(size, size, size)));
    }
    this.smoke.instanceMatrix.needsUpdate = true;
  }
}

const UP = new Vector3(0, 1, 0);

/** A nuvem incha, fica e murcha. */
function spreadOf(age: number): number {
  return Math.min(1, age / 0.7, Math.max(0, (SMOKE_TIME - age) / 1.6)) ** 0.5;
}
