import { Group, Mesh, type ShaderMaterial, type Vector3 } from 'three';
import { boxesOf } from '../kart/boxes';
import { itemIndex } from '../kart/items';
import type { RaceView } from '../kart/raceView';
import type { GameMap } from '../map/types';
import { Track, type TrackSpot } from '../sim/track';
import { boxGeometry, itemGeometry } from './itemModels';

const CHASE = 26;
const BOX_HEIGHT = 0.95;
/** Caixa longe nem aparece na neblina. */
const BOX_REACH = 95;
const ROLLS = new Set([itemIndex('fardo'), itemIndex('bombona')]);
const HEN = itemIndex('galinha');

/** Caixas de item e o que foi jogado na pista. */
export class RaceMeshes {
  readonly group = new Group();
  private boxes: readonly TrackSpot[] = [];
  private cubes: Mesh[] = [];
  private readonly things = new Map<number, Mesh>();

  constructor(private readonly material: ShaderMaterial) {}

  setMap(map: GameMap): void {
    for (const mesh of [...this.cubes, ...this.things.values()]) mesh.removeFromParent();
    this.things.clear();
    this.boxes = map.track ? boxesOf(map.id, new Track(map.track)) : [];
    if (this.boxes.length === 0) {
      this.cubes = [];
      return;
    }
    const geometry = this.cubes[0]?.geometry ?? boxGeometry();
    this.cubes = this.boxes.map(({ x, y, z }) => {
      const mesh = new Mesh(geometry, this.material);
      mesh.position.set(x, y + BOX_HEIGHT, z);
      this.group.add(mesh);
      return mesh;
    });
  }

  update(race: RaceView | null, eye: Vector3, dt: number, seconds: number): void {
    const [, , , taken, , things] = race ?? [0, 0, 0, 0, [], []];
    this.cubes.forEach((cube, i) => {
      cube.visible = Math.floor(taken / 2 ** i) % 2 === 0 && cube.position.distanceTo(eye) < BOX_REACH;
      cube.position.y = this.boxes[i].y + BOX_HEIGHT + Math.sin(seconds * 2.5 + i) * 0.1;
      cube.rotation.set(seconds * 0.7, seconds * 1.5 + i, 0);
    });
    const present = new Set(things.map(([id]) => id));
    for (const [id, mesh] of this.things) {
      if (present.has(id)) continue;
      mesh.removeFromParent();
      this.things.delete(id);
    }
    const ease = 1 - Math.exp(-CHASE * dt);
    for (const [id, kind, x, y, z] of things) {
      let mesh = this.things.get(id);
      if (!mesh) {
        mesh = new Mesh(itemGeometry(kind), this.material);
        mesh.position.set(x, y, z);
        mesh.rotation.order = 'YXZ';
        this.things.set(id, mesh);
        this.group.add(mesh);
      }
      const [dx, dz] = [x - mesh.position.x, z - mesh.position.z];
      mesh.position.x += dx * ease;
      mesh.position.y += (y - mesh.position.y) * ease;
      mesh.position.z += dz * ease;
      if (Math.hypot(dx, dz) > 0.02) mesh.rotation.y = Math.atan2(-dx, -dz);
      if (ROLLS.has(kind)) mesh.rotation.z = Math.sin(seconds * 24) * 0.12;
      if (kind === HEN) mesh.position.y = y + Math.abs(Math.sin(seconds * 16)) * 0.25;
    }
  }
}
