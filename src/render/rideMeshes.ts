import { CircleGeometry, Group, Mesh, MeshBasicMaterial, type BufferGeometry, type ShaderMaterial } from 'three';
import { carPiecesOf } from '../map/parking';
import type { GameMap } from '../map/types';
import type { RemoteView } from '../net/interpolation';
import { partsOf } from '../pieces';
import { liftOf } from '../sim/cars';
import { inKart, isRiding } from '../sim/drive';
import type { World } from '../sim/types';
import { mergeParts } from './arenaMeshes';
import { flameGeometry, haloGeometry, kartGeometry, KART_PAINTS, sparkGeometry } from './kartModel';

/** Derrapando, a traseira sai mais do que a conta diz, que é pra ver. */
const DRIFT_LEAN = 0.38;
const SPIN_SPEED = 13;
const SLOPE_REACH = 1;
/** A carroceria deita pra fora da curva: quanto por radiano por segundo, e o máximo. */
const ROLL = { per: 0.055, most: 0.1 };
const shortest = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

interface Extras {
  flame: Mesh;
  spark: Mesh;
  halo: Mesh;
}

/** Como o veículo aparece: rumo com a escorregada e o rodopio, e a inclinação da ladeira. Quem dirige copia. */
export interface Lean {
  yaw: number;
  pitch: number;
  /** Quanto a traseira já escorregou. */
  slip: number;
  heading: number;
  roll: number;
}

/** Carros do mapa e karts. O que anda segue quem dirige, e o parado fica onde o host disse. */
export class RideMeshes {
  readonly group = new Group();
  private cars: Mesh[] = [];
  private readonly karts = new Map<number, Mesh & { extras?: Extras }>();
  private readonly paints = new Map<string, BufferGeometry>();
  private readonly shade = new MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.32, depthWrite: false });
  private readonly blob = new CircleGeometry(1, 14).rotateX(-Math.PI / 2).scale(1.1, 1, 2.1);
  private readonly leans = new Map<number, Lean>();
  private flame: BufferGeometry | null = null;
  private spark: BufferGeometry | null = null;
  private halo: BufferGeometry | null = null;

  constructor(private readonly material: ShaderMaterial) {}

  private shadowed(geometry: BufferGeometry, small = false): Mesh {
    const mesh = new Mesh(geometry, this.material);
    const shadow = new Mesh(this.blob, this.shade);
    shadow.position.y = 0.03;
    if (small) shadow.scale.set(0.75, 1, 0.55);
    mesh.add(shadow);
    mesh.rotation.order = 'YXZ';
    this.group.add(mesh);
    return mesh;
  }

  setMap(map: GameMap): void {
    for (const mesh of this.cars) {
      mesh.geometry.dispose();
      mesh.removeFromParent();
    }
    this.clearKarts();
    this.cars = carPiecesOf(map).map((piece) => this.shadowed(mergeParts(partsOf({ ...piece, at: [0, 0, 0], turn: 0 }))));
  }

  private clearKarts(): void {
    for (const mesh of this.karts.values()) mesh.removeFromParent();
    this.karts.clear();
    this.leans.clear();
  }

  private kartOf(id: number): Mesh & { extras?: Extras } {
    let mesh: (Mesh & { extras?: Extras }) | undefined = this.karts.get(id);
    if (mesh) return mesh;
    const paint = KART_PAINTS[id % KART_PAINTS.length];
    if (!this.paints.has(paint)) this.paints.set(paint, kartGeometry(paint));
    mesh = this.shadowed(this.paints.get(paint)!, true);
    this.flame ??= flameGeometry();
    this.spark ??= sparkGeometry();
    this.halo ??= haloGeometry();
    mesh.extras = { flame: new Mesh(this.flame, this.material), spark: new Mesh(this.spark, this.material), halo: new Mesh(this.halo, this.material) };
    mesh.add(mesh.extras.flame, mesh.extras.spark, mesh.extras.halo);
    this.karts.set(id, mesh);
    return mesh;
  }

  /** Ladeira debaixo do kart, de frente pra trás. */
  private slope({ track }: World, { x, y, z, heading, grounded }: RemoteView): number {
    if (!track || !grounded) return 0;
    const place = track.locate(x, y, z);
    const rise = (track.at(place.along + SLOPE_REACH).y - track.at(place.along - SLOPE_REACH).y) / (SLOPE_REACH * 2);
    return Math.atan(rise * (-Math.sin(heading) * place.dx - Math.cos(heading) * place.dz));
  }

  leanOf(id: number): Lean | null {
    return this.leans.get(id) ?? null;
  }

  update(views: readonly RemoteView[], world: World, dt: number, seconds: number): void {
    const drivers = new Map(views.filter(isRiding).map((view) => [view.id, view]));
    for (const [id, mesh] of this.karts) {
      if (drivers.has(id)) continue;
      mesh.removeFromParent();
      this.karts.delete(id);
    }
    for (const id of this.leans.keys()) if (!drivers.has(id)) this.leans.delete(id);
    world.cars?.forEach((car, i) => {
      this.cars[i]?.position.set(car.x, car.y, car.z);
      this.cars[i]?.rotation.set(0, car.yaw, 0);
    });
    const ease = 1 - Math.exp(-7 * dt);
    for (const view of drivers.values()) {
      const kart = inKart(view);
      const mesh = kart ? this.kartOf(view.id) : this.cars[view.ride];
      if (!mesh) continue;
      const lean = this.leans.get(view.id) ?? { yaw: view.heading, pitch: 0, slip: 0, heading: view.heading, roll: 0 };
      const slip = lean.slip + (-view.drift * DRIFT_LEAN - lean.slip) * ease;
      const turning = dt > 0 ? shortest(view.heading - lean.heading) / dt : 0;
      const roll = lean.roll + (Math.max(-ROLL.most, Math.min(ROLL.most, -turning * ROLL.per)) - lean.roll) * ease;
      const next = { slip, roll, heading: view.heading, yaw: view.heading + slip + (view.spinning ? seconds * SPIN_SPEED : 0), pitch: lean.pitch + (this.slope(world, view) - lean.pitch) * ease };
      this.leans.set(view.id, next);
      mesh.position.set(view.x, view.y - liftOf(kart ? undefined : world.cars?.[view.ride]), view.z);
      mesh.rotation.set(next.pitch, next.yaw, next.roll);
      if (kart) this.dress(mesh, view, seconds);
    }
  }

  private dress({ extras }: Mesh & { extras?: Extras }, { boosting, drift, starred, grounded }: RemoteView, seconds: number): void {
    const { flame, spark, halo } = extras!;
    flame.visible = boosting;
    flame.scale.setScalar(0.85 + Math.sin(seconds * 47) * 0.25);
    flame.position.z = 1.15 * (1 - flame.scale.z);
    spark.visible = drift !== 0 && grounded;
    spark.scale.set(1, 0.7 + Math.sin(seconds * 61) * 0.4, 0.8 + Math.sin(seconds * 39) * 0.5);
    halo.visible = starred;
    halo.rotation.y = seconds * 6;
  }
}
