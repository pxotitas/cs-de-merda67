import { Group, Mesh, type ShaderMaterial, type Sprite } from 'three';
import { FLAG_STATE, readFlags, type FlagsView } from '../combat/flags';
import type { Team } from '../map/types';
import { partsOf } from '../pieces';
import { mergeParts } from './arenaMeshes';
import { createLabel } from './nameTag';

const HEIGHT = 2.6;
const ON_BACK = { scale: 0.62, behind: 0.34, up: 0.55, lean: 0.3 };
const LABELS: Record<Team, [text: string, color: string]> = { blue: ['bandeira azul', '#a9cdff'], red: ['bandeira vermelha', '#ffb3a6'] };

/** As duas bandeiras do rouba-bandeira, no chão ou nas costas de quem roubou. */
export class FlagMeshes {
  readonly group = new Group();
  private readonly flags: { mesh: Mesh; label: Sprite }[];

  constructor(material: ShaderMaterial) {
    this.flags = (['blue', 'red'] as const).map((team) => {
      const mesh = new Mesh(mergeParts(partsOf({ kind: 'flag', at: [0, 0, 0], cloth: `wool_${team}`, height: HEIGHT })), material);
      mesh.rotation.order = 'YXZ';
      const label = createLabel(...LABELS[team]);
      label.material.depthTest = false;
      this.group.add(mesh, label);
      return { mesh, label };
    });
    this.group.visible = false;
  }

  update(view: FlagsView | null, selfId: number, placeOf: (id: number) => { x: number; y: number; z: number; yaw: number } | null): void {
    this.group.visible = view !== null;
    if (!view) return;
    readFlags(view).forEach(({ state, x, y, z, carrier }, i) => {
      const { mesh, label } = this.flags[i];
      const holder = state === FLAG_STATE.carried ? placeOf(carrier) : null;
      const own = holder !== null && carrier === selfId;
      mesh.visible = label.visible = !own;
      const at = holder ?? { x, y, z, yaw: 0 };
      label.position.set(at.x, at.y + HEIGHT + 0.3, at.z);
      mesh.scale.setScalar(holder ? ON_BACK.scale : 1);
      mesh.rotation.set(holder ? ON_BACK.lean : 0, at.yaw, 0);
      const behind = holder ? ON_BACK.behind : 0;
      mesh.position.set(at.x + Math.sin(at.yaw) * behind, at.y + (holder ? ON_BACK.up : 0), at.z + Math.cos(at.yaw) * behind);
    });
  }
}
