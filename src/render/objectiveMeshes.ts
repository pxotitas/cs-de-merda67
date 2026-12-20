import { Group, Mesh, MeshBasicMaterial, RingGeometry, type ShaderMaterial, type Sprite } from 'three';
import { BOMB_STATE, type BombView } from '../combat/bomb';
import { sitesOf } from '../map/sites';
import type { GameMap } from '../map/types';
import { BOMB } from '../sim/config';
import { weaponIndex } from '../sim/weapons';
import { createLabel, disposeNameTag } from './nameTag';
import { weaponGeometry } from './weaponMesh';

const MARK = '#ffe21a';
const LABEL_HEIGHT = 2.6;
const LIFT = 0.03;
const BOMB_SCALE = 1.6;

/** O que o modo casual põe no mapa: os dois lugares de plantar e a bombona. */
export class ObjectiveMeshes {
  readonly group = new Group();
  private readonly bomb: Mesh;
  private readonly rings = [0, 1].map(() => new Mesh(new RingGeometry(BOMB.siteRadius - 0.14, BOMB.siteRadius, 4, 1, Math.PI / 4).rotateX(-Math.PI / 2), new MeshBasicMaterial({ color: MARK, transparent: true, opacity: 0.8, depthWrite: false })));
  private labels: Sprite[] = [];
  private shown = '';

  constructor(material: ShaderMaterial) {
    this.bomb = new Mesh(weaponGeometry(weaponIndex('bombona')), material);
    this.bomb.scale.setScalar(BOMB_SCALE);
    this.group.add(this.bomb, ...this.rings);
    this.group.visible = false;
  }

  /** holder: onde está quem carrega, se der pra ver. */
  update(map: GameMap, view: BombView | null, holder: { x: number; y: number; z: number; yaw: number } | null, seconds: number): void {
    this.group.visible = view !== null;
    if (!view) return;
    const [state, x, y, z, , attackers, left] = view;
    const key = `${map.id}:${attackers}`;
    if (key !== this.shown) this.place(map, attackers);
    this.shown = key;
    this.bomb.visible = state !== BOMB_STATE.gone && (state !== BOMB_STATE.carried || holder !== null);
    if (holder) {
      // Nas costas de quem carrega.
      this.bomb.position.set(holder.x + Math.sin(holder.yaw) * 0.42, holder.y + 0.86, holder.z + Math.cos(holder.yaw) * 0.42);
      this.bomb.rotation.set(0, holder.yaw + Math.PI, 0);
      this.bomb.scale.setScalar(BOMB_SCALE * 0.7);
      return;
    }
    this.bomb.position.set(x, y, z);
    this.bomb.rotation.set(0, 0, 0);
    // Incha cada vez mais rápido quando está acabando.
    const hurry = state === BOMB_STATE.armed ? 2 + (1 - left / (BOMB.fuseTicks / 60)) * 12 : 0;
    this.bomb.scale.setScalar(BOMB_SCALE * (1 + Math.abs(Math.sin(seconds * hurry)) * 0.12));
  }

  private place(map: GameMap, attackers: number): void {
    for (const label of this.labels) {
      label.removeFromParent();
      disposeNameTag(label);
    }
    this.labels = sitesOf(map, attackers === 0 ? 'blue' : 'red').map(({ name, letter, x, y, z }, i) => {
      this.rings[i].position.set(x, y + LIFT, z);
      const label = createLabel(`${letter} · ${name.replace(/^\w+ /, '')}`, MARK, 1.4);
      label.material.depthTest = false;
      label.position.set(x, y + LABEL_HEIGHT, z);
      this.group.add(label);
      return label;
    });
  }
}
