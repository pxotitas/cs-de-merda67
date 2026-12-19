import { CircleGeometry, Group, Vector3, Mesh, MeshBasicMaterial, type BufferGeometry, type ShaderMaterial } from 'three';
import { carPiecesOf } from '../map/parking';
import type { GameMap } from '../map/types';
import type { RemoteView } from '../net/interpolation';
import { CABINS, DRIVER_SEAT, carCenter, seatPlace, sideOf } from '../sim/cabin';
import { ZONE } from '../sim/carHull';
import { inCar, inKart, isRiding } from '../sim/drive';
import { DRIVE } from '../sim/driveConfig';
import type { World } from '../sim/types';
import { CarMesh } from './carMesh';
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

/** Onde alguém está dentro do carro desenhado. */
export interface Rider {
  at: Vector3;
  /** Pra onde apontam as pernas: pra frente sentado, e pra dentro com o corpo na janela. */
  legs: number;
}

/** Carros do mapa e karts. O que anda segue quem dirige, e o parado fica onde o host disse. */
export class RideMeshes {
  readonly group = new Group();
  private cars: CarMesh[] = [];
  private cabins: (typeof CABINS)[keyof typeof CABINS][] = [];
  private readonly karts = new Map<number, Mesh & { extras?: Extras }>();
  private readonly paints = new Map<string, BufferGeometry>();
  private readonly shade = new MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.32, depthWrite: false });
  private readonly blob = new CircleGeometry(1, 14).rotateX(-Math.PI / 2).scale(1.1, 1, 2.1);
  private readonly leans = new Map<number, Lean>();
  private flame: BufferGeometry | null = null;
  private spark: BufferGeometry | null = null;
  private halo: BufferGeometry | null = null;

  constructor(private readonly material: ShaderMaterial) {}

  private shadow(scale: [number, number, number]): Mesh {
    const shadow = new Mesh(this.blob, this.shade);
    shadow.position.y = 0.03;
    shadow.scale.set(...scale);
    return shadow;
  }

  private shadowed(geometry: BufferGeometry): Mesh {
    const mesh = new Mesh(geometry, this.material);
    mesh.add(this.shadow([0.75, 1, 0.55]));
    mesh.rotation.order = 'YXZ';
    this.group.add(mesh);
    return mesh;
  }

  setMap(map: GameMap): void {
    for (const car of this.cars) car.dispose();
    this.clearKarts();
    const pieces = carPiecesOf(map);
    this.cabins = pieces.map(({ model = 'sedan' }) => CABINS[model]);
    this.cars = pieces.map((piece, i) => {
      const car = new CarMesh(piece, this.material, this.cabins[i].length);
      car.root.add(this.shadow([1, 1, 1]));
      this.group.add(car.root);
      return car;
    });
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
    mesh = this.shadowed(this.paints.get(paint)!);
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

  /** O lugar de alguém no carro como ele aparece na tela, e não como a rede contou. */
  riderOf({ ride, seat, lean, yaw }: Pick<RemoteView, 'ride' | 'seat' | 'lean' | 'yaw'>): Rider | null {
    const car = this.cars[ride]?.root;
    if (!car) return null;
    const heading = car.rotation.y;
    const { x, y, z } = seatPlace(car.position, heading, this.cabins[ride], seat, lean);
    // Na janela, a perna entra no carro: do banco da esquerda ela aponta pra direita.
    return { at: new Vector3(x, y, z), legs: lean > 0.5 ? heading + (sideOf(seat) * Math.PI) / 2 : lean > 0 ? yaw + shortest(heading - yaw) : heading };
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
      let open = 0;
      for (const { ride, seat, lean } of views) if (ride === i && lean > 0) open |= 1 << (sideOf(seat) < 0 ? ZONE.leftGlass : ZONE.rightGlass);
      this.cars[i]?.root.position.set(car.x, car.y, car.z);
      this.cars[i]?.root.rotation.set(0, car.yaw, 0);
      this.cars[i]?.update(car, open, seconds);
    });
    const ease = 1 - Math.exp(-7 * dt);
    for (const view of drivers.values()) {
      const kart = inKart(view);
      const passenger = inCar(view) && view.seat !== DRIVER_SEAT;
      const mesh = kart ? this.kartOf(view.id) : this.cars[view.ride]?.root;
      if (!mesh || passenger) continue;
      const lean = this.leans.get(view.id) ?? { yaw: view.heading, pitch: 0, slip: 0, heading: view.heading, roll: 0 };
      const slip = lean.slip + (-view.drift * DRIFT_LEAN - lean.slip) * ease;
      const turning = dt > 0 ? shortest(view.heading - lean.heading) / dt : 0;
      const roll = lean.roll + (Math.max(-ROLL.most, Math.min(ROLL.most, -turning * ROLL.per)) - lean.roll) * ease;
      const next = { slip, roll, heading: view.heading, yaw: view.heading + slip + (view.spinning ? seconds * SPIN_SPEED : 0), pitch: lean.pitch + (this.slope(world, view) - lean.pitch) * ease };
      this.leans.set(view.id, next);
      const at = kart ? { x: view.x, y: view.y - DRIVE.kartSeat, z: view.z } : carCenter(view, view.heading, this.cabins[view.ride], view.seat, view.lean);
      mesh.position.set(at.x, at.y, at.z);
      mesh.rotation.set(next.pitch, next.yaw, next.roll);
      if (kart) this.dress(mesh as Mesh & { extras?: Extras }, view, seconds);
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
