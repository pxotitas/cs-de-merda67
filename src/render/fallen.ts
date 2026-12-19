import { Mesh, Quaternion, Vector3, type ShaderMaterial } from 'three';
import { partsOf, type Piece } from '../pieces';
import { mergeParts } from './arenaMeshes';
import { isCutout } from './materials';

const FALL = { time: 0.62, bounce: 0.16, settle: 5 };
const FLY = { gravity: 16, lift: 2.6, perSpeed: 0.42, most: 9, push: 0.85, spin: 7, rest: 0.18 };
const FLAT = Math.PI / 2 - 0.04;
const UP = new Vector3(0, 1, 0);

/** Uma peça que levou uma batida: tomba em volta do pé, ou sai voando e rola até parar. */
export class Fallen {
  readonly mesh: Mesh;
  private age = 0;
  private readonly from: Vector3;
  private readonly way: Vector3;
  private readonly axis: Vector3;
  private readonly turned = new Quaternion();

  constructor(piece: Piece, private readonly style: 'voa' | 'tomba', way: number, private readonly force: number, material: ShaderMaterial) {
    // Fio de poste não deita junto: arrebenta.
    const bare = piece.kind === 'pole' ? { ...piece, wires: 0 } : piece;
    const parts = partsOf({ ...bare, at: [0, 0, 0] } as Piece).filter((part) => !isCutout(part.material));
    this.mesh = new Mesh(mergeParts(parts), material);
    this.from = new Vector3(...piece.at);
    this.mesh.position.copy(this.from);
    this.way = new Vector3(Math.sin(way), 0, Math.cos(way));
    this.axis = UP.clone().cross(this.way);
  }

  update(dt: number): void {
    this.age += dt;
    if (this.style === 'tomba') this.tip();
    else this.roll();
  }

  private tip(): void {
    const t = this.age / FALL.time;
    const late = this.age - FALL.time;
    const angle = t < 1 ? FLAT * t ** 2.4 : FLAT - Math.abs(Math.sin(late * 9)) * FALL.bounce * Math.exp(-late * FALL.settle);
    this.mesh.quaternion.setFromAxisAngle(this.axis, angle);
  }

  private roll(): void {
    const speed = Math.min(FLY.most, this.force);
    const lift = FLY.lift + speed * FLY.perSpeed;
    const air = (lift * 2) / FLY.gravity;
    const hop = air * 0.5;
    const t = Math.min(this.age, air + hop);
    // Um voo e um pulinho com metade da altura.
    const second = t > air ? t - air : -1;
    const height = second < 0 ? lift * t - (FLY.gravity * t * t) / 2 : (lift / 2) * second - (FLY.gravity * second * second) / 2;
    const done = t / (air + hop);
    this.mesh.position.copy(this.from).addScaledVector(this.way, speed * FLY.push * t * (1 - done * 0.4));
    this.mesh.position.y = this.from.y + Math.max(0, height) + FLY.rest * done;
    const whole = Math.round((FLY.spin * speed * 0.25 * (air + hop)) / Math.PI) * Math.PI + Math.PI / 2;
    this.mesh.quaternion.setFromAxisAngle(this.axis, whole * (1 - (1 - done) ** 1.6));
    this.mesh.quaternion.multiply(this.turned.setFromAxisAngle(UP, done * 1.4));
  }
}
