import { BoxGeometry, DoubleSide, Group, Mesh, MeshBasicMaterial, type BufferGeometry, type ShaderMaterial } from 'three';
import type { Car as CarPiece } from '../pieces/car';
import { TIRES, ZONE, isBroken, tireSide } from '../sim/carHull';
import type { Car } from '../sim/cars';
import { buildCar, glassLeft, type CarModel } from './carModel';

/** Pneu furado: quanto a lataria arria e deita pra ele. */
const SAG = { drop: 0.035, tilt: 0.03 };
const PUFFS = 4;
const PUFF_TIME = 1.5;

const pane = new MeshBasicMaterial({ color: '#cfeaf6', transparent: true, opacity: 0.32, side: DoubleSide, depthWrite: false });
const soot = new MeshBasicMaterial({ color: '#4b4744' });
const puff = new BoxGeometry(0.34, 0.34, 0.34);

/** Um carro desenhado: lata, vidro que some por partes e fumaça do motor. */
export class CarMesh {
  readonly root = new Group();
  private readonly model: CarModel;
  private readonly body: Mesh;
  private readonly glass = new Mesh<BufferGeometry, MeshBasicMaterial>(undefined, pane);
  private readonly smoke = Array.from({ length: PUFFS }, () => new Mesh(puff, soot));
  private gone = -1;

  constructor(piece: CarPiece, material: ShaderMaterial, private readonly length: number) {
    this.model = buildCar(piece);
    this.body = new Mesh(this.model.body, material);
    this.body.rotation.order = 'YXZ';
    this.body.add(this.glass, ...this.smoke);
    this.root.rotation.order = 'YXZ';
    this.root.add(this.body);
  }

  /** open: as janelas por onde tem gente pra fora, com os mesmos bits do estrago. */
  update(car: Car, open: number, seconds: number): void {
    const gone = (car.damage | open) & 0xf0;
    if (gone !== this.gone) {
      this.gone = gone;
      this.glass.geometry.dispose();
      const left = glassLeft(this.model, gone);
      this.glass.visible = left !== null;
      if (left) this.glass.geometry = left;
    }
    let [side, front, flat] = [0, 0, 0];
    for (let tire = 0; tire < TIRES; tire++) {
      if (!isBroken(car, tire)) continue;
      side += tireSide(tire);
      front += tire < 2 ? 1 : -1;
      flat++;
    }
    this.body.position.y = -flat * SAG.drop;
    this.body.rotation.set(-front * SAG.tilt, 0, -side * SAG.tilt);
    const burning = isBroken(car, ZONE.engine);
    this.smoke.forEach((one, i) => {
      one.visible = burning;
      const age = (seconds / PUFF_TIME + i / PUFFS) % 1;
      one.position.set(Math.sin(i * 2.4 + seconds) * 0.25 * age, 1 + age * 1.9, -this.length * 0.7 + age * 0.5);
      one.scale.setScalar((0.35 + age) * (1 - age ** 3));
      one.rotation.set(age * 2, i, age);
    });
  }

  dispose(): void {
    this.model.body.dispose();
    for (const geometry of this.model.panes) geometry.dispose();
    this.glass.geometry.dispose();
    this.root.removeFromParent();
  }
}
