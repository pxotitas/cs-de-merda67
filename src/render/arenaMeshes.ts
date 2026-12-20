import { Group, Mesh, Vector3, type BufferGeometry, type ShaderMaterial } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { DROPS, type DropKind } from '../combat/drops';
import type { GameMap } from '../map/types';
import { breakOf, breakablesOf, type Stuff } from '../map/breaks';
import type { Knock } from '../net/protocol';
import { partsOf, type Piece } from '../pieces';
import { chamferBox, lathe } from '../pieces/geometry';
import type { Part } from '../pieces/types';
import type { LooseThings } from '../session/session';
import { WEAPONS } from '../sim/weapons';
import { flyingGeometry } from './flyingModels';
import { isCutout } from './materials';
import { Fallen } from './fallen';
import { Mesher } from './mesher';
import { SUN_DIRECTION } from './sun';

const DROP_PARTS: Record<DropKind, () => Part[]> = {
  munição: () => [
    { geometry: chamferBox(0.42, 0.26, 0.28, 0.04), material: 'camo' },
    { geometry: chamferBox(0.44, 0.07, 0.3, 0.02, 0, 0.1), material: 'hay' },
  ],
  curativo: () => [
    { geometry: chamferBox(0.4, 0.26, 0.3, 0.04), material: 'wool_white' },
    { geometry: chamferBox(0.2, 0.27, 0.07, 0.01, 0, 0.005), material: 'wool_red' },
    { geometry: chamferBox(0.07, 0.27, 0.2, 0.01, 0, 0.005), material: 'wool_red' },
  ],
  granadas: () => [
    { geometry: lathe([[0.08, 0], [0.16, 0.1], [0.13, 0.24], [0.05, 0.32]], 8, 4), material: 'leaves' },
    { geometry: chamferBox(0.06, 0.08, 0.06, 0.01, 0, 0.32), material: 'gun_metal' },
  ],
  bugigangas: () => [
    { geometry: chamferBox(0.38, 0.22, 0.28, 0.03), material: 'plastic_orange' },
    { geometry: chamferBox(0.4, 0.05, 0.3, 0.02, 0, 0.2), material: 'plastic_yellow' },
    { geometry: chamferBox(0.16, 0.04, 0.04, 0.01, 0, 0.3), material: 'gun_metal' },
    ...[-0.06, 0.06].map((x) => ({ geometry: chamferBox(0.04, 0.08, 0.04, 0.01, x, 0.24), material: 'gun_metal' as const })),
  ],
};
/** Coisa voando fica maior que o real, senão ninguém vê chegando. */
const FLYING_SCALE = 1.7;
/** Pastel sai girando, porque ninguém joga pastel de ponta. */
const TUMBLING = 'pasteleira';
/** Quanto do caminho até a posição nova anda por segundo. */
const CHASE = 26;

export function mergeParts(parts: readonly Part[]): BufferGeometry {
  const mesher = new Mesher({ sun: SUN_DIRECTION });
  for (const part of parts) mesher.add(part, { tint: 1, shadeFrom: null });
  return mesher.build()[0].geometry;
}

/** O que se mexe no mapa: o que ainda não quebrou, projéteis no ar e o que caiu no chão. */
export class ArenaMeshes {
  readonly group = new Group();
  private readonly dropGeometry = DROPS.map((kind) => mergeParts(DROP_PARTS[kind]()));
  private readonly whole: Mesh;
  private readonly glass: Mesh;
  private readonly moving = new Map<number, Mesh>();
  private readonly dropped = new Map<number, Mesh>();
  private map: GameMap | null = null;
  private shownBroken = '';
  /** O que foi derrubado e ainda está no chão. */
  private readonly fallen = new Map<number, Fallen>();
  private loose: readonly Piece[] = [];
  private pieces: { solid: BufferGeometry | null; glass: BufferGeometry | null }[] = [];

  constructor(private readonly material: ShaderMaterial, glass: ShaderMaterial) {
    this.whole = new Mesh(undefined, material);
    this.glass = new Mesh(undefined, glass);
    this.group.add(this.whole, this.glass);
  }

  setMap(map: GameMap): void {
    this.map = map;
    for (const list of [this.moving, this.dropped]) {
      for (const mesh of list.values()) mesh.removeFromParent();
      list.clear();
    }
    for (const one of this.fallen.values()) one.mesh.removeFromParent();
    this.fallen.clear();
    this.prepare();
    this.buildBreakables([]);
  }

  /** Monta cada peça uma vez só. Quando algo quebra, juntar o que sobrou é só copiar números. */
  private prepare(): void {
    for (const { solid, glass } of this.pieces) for (const geometry of [solid, glass]) geometry?.dispose();
    this.loose = breakablesOf(this.map!);
    this.pieces = this.loose.map((piece) => {
      const parts = partsOf(piece);
      const pick = (cutout: boolean) => {
        const list = parts.filter(({ material }) => isCutout(material) === cutout);
        return list.length > 0 ? mergeParts(list) : null;
      };
      return { solid: pick(false), glass: pick(true) };
    });
  }

  private buildBreakables(broken: readonly number[]): void {
    this.shownBroken = broken.join();
    const left = this.pieces.filter((_, i) => !broken.includes(i));
    const fill = (mesh: Mesh, list: readonly (BufferGeometry | null)[]) => {
      const whole = list.filter((geometry) => geometry !== null);
      mesh.geometry.dispose();
      mesh.visible = whole.length > 0;
      if (whole.length > 0) mesh.geometry = mergeGeometries(whole);
    };
    fill(this.whole, left.map(({ solid }) => solid));
    fill(this.glass, left.map(({ glass }) => glass));
  }

  private topple(knocks: readonly Knock[], dt: number): void {
    for (const [index, one] of this.fallen) {
      if (knocks.some(([piece]) => piece === index)) continue;
      const { toss, stuff } = breakOf(this.loose[index])!;
      if (toss) this.onSmash(stuff, one.center, this.loose[index].kind === 'barrel');
      one.mesh.removeFromParent();
      this.fallen.delete(index);
    }
    for (const [index, way, force] of knocks) {
      let one = this.fallen.get(index);
      if (!one) {
        const piece = this.loose[index];
        one = new Fallen(piece, breakOf(piece)!.knock ?? 'arremessa', way, force, this.material);
        this.fallen.set(index, one);
        this.group.add(one.mesh);
        this.onKnock(index, one.mesh.position);
      }
      one.update(dt);
    }
  }

  /** Alguma coisa acabou de ser derrubada. */
  onKnock: (piece: number, at: Vector3) => void = () => {};
  /** O que tinha sido jogado pro alto caiu e acabou. burst: já tem explosão própria. */
  onSmash: (stuff: Stuff, at: Vector3, burst: boolean) => void = () => {};

  update({ flying, broken, knocks, drops }: LooseThings, dt: number, seconds: number): void {
    this.topple(knocks, dt);
    if (broken.join() !== this.shownBroken) this.buildBreakables(broken);
    this.sync(this.moving, flying, flyingGeometry);
    this.sync(this.dropped, drops, (kind) => this.dropGeometry[kind]);
    const ease = 1 - Math.exp(-CHASE * dt);
    for (const [id, weapon, x, y, z] of flying) {
      const mesh = this.moving.get(id)!;
      const to = new Vector3(x, y, z);
      const way = to.clone().sub(mesh.position);
      mesh.position.addScaledVector(way, ease);
      mesh.scale.setScalar(FLYING_SCALE);
      const spins = WEAPONS[weapon].projectile!.bounce > 0 || WEAPONS[weapon].projectile!.effect === 'spring' || WEAPONS[weapon].id === TUMBLING;
      if (spins) mesh.rotation.set(seconds * 9 + id, seconds * 6, 0);
      // A frente dos modelos é -z, e lookAt aponta o +z da malha.
      else if (way.lengthSq() > 1e-4) mesh.lookAt(mesh.position.clone().sub(way));
    }
    for (const [id, , x, y, z] of drops) {
      const mesh = this.dropped.get(id)!;
      mesh.position.set(x, y + 0.14 + Math.sin(seconds * 2.4 + id) * 0.05, z);
      mesh.rotation.y = seconds * 1.8 + id;
    }
  }

  private sync(meshes: Map<number, Mesh>, list: LooseThings['flying'], geometryOf: (kind: number) => BufferGeometry): void {
    const present = new Set(list.map(([id]) => id));
    for (const [id, mesh] of meshes) {
      if (present.has(id)) continue;
      mesh.removeFromParent();
      meshes.delete(id);
    }
    for (const [id, kind, x, y, z] of list) {
      if (meshes.has(id)) continue;
      const mesh = new Mesh(geometryOf(kind), this.material);
      mesh.position.set(x, y, z);
      meshes.set(id, mesh);
      this.group.add(mesh);
    }
  }
}
