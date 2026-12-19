import { Group, Mesh, type ShaderMaterial } from 'three';
import { JANITOR_STATE, type JanitorView } from '../combat/janitor';
import { chamferBox, convex, lathe } from '../pieces/geometry';
import { painted } from '../pieces/kit';
import type { Part } from '../pieces/types';
import { mergeParts } from './arenaMeshes';
import type { Color } from './palette';

const CHASE = 12;
const dark = (...shapes: ReturnType<typeof chamferBox>[]): Part[] => shapes.map((shape) => ({ geometry: painted(shape, 'preto'), material: 'palette' }));
const tinted = (color: Color, ...shapes: ReturnType<typeof chamferBox>[]): Part[] => shapes.map((shape) => ({ geometry: painted(shape, color), material: 'palette' }));
const glowing = (...shapes: ReturnType<typeof chamferBox>[]): Part[] => shapes.map((geometry) => ({ geometry, material: 'lamp_panel' }));

/** Sombra comprida de macacão, com boné, sorriso aceso e um esfregão. Frente pra -z, pés em y = 0. */
const body = () => mergeParts([
  ...dark(
    lathe([[0.17, 0.95], [0.25, 1.35], [0.2, 1.72], [0.07, 1.82]], 7),
    lathe([[0.13, 1.8], [0.2, 1.95], [0.19, 2.15], [0.1, 2.26]], 7),
  ),
  ...tinted('roxo escuro', chamferBox(0.4, 0.62, 0.3, 0.06, 0, 0.88, 0), chamferBox(0.06, 0.5, 0.32, 0.02, -0.12, 1.36, 0), chamferBox(0.06, 0.5, 0.32, 0.02, 0.12, 1.36, 0)),
  ...tinted('vermelho', lathe([[0.215, 2.12], [0.2, 2.28], [0.08, 2.34]], 8), chamferBox(0.3, 0.03, 0.24, 0.01, 0, 2.12, -0.26)),
  ...glowing(
    chamferBox(0.065, 0.075, 0.03, 0, -0.08, 2.01, -0.195),
    chamferBox(0.065, 0.075, 0.03, 0, 0.08, 2.01, -0.195),
    ...[-0.11, -0.055, 0, 0.055, 0.11].map((x) => chamferBox(0.042, 0.05, 0.03, 0, x, 1.885 + Math.abs(x) * 0.35, -0.175)),
  ),
]);
const limb = (length: number, wide: number) => mergeParts(dark(lathe([[wide, 0], [wide * 0.75, -length * 0.5], [wide * 0.8, -length]], 6), convex([[-0.05, -length, 0.05], [0.05, -length, 0.05], [-0.06, -length, -0.1], [0.06, -length, -0.1], [0, -length - 0.14, -0.06]])));
const mop = () => mergeParts([...tinted('madeira', lathe([[0.025, -1.5], [0.025, 0.5]], 6)), ...tinted('cinza', lathe([[0.2, -1.75], [0.14, -1.55], [0.04, -1.45]], 8))]);

/** O zelador dos backrooms. */
export class JanitorMesh {
  readonly group = new Group();
  private readonly legs: Mesh[] = [];
  private readonly arms: Mesh[] = [];
  private built = false;
  private walked = 0;

  constructor(private readonly material: ShaderMaterial) {
    this.group.visible = false;
  }

  private build(): void {
    this.built = true;
    const make = (geometry: ReturnType<typeof body>, x: number, y: number) => {
      const mesh = new Mesh(geometry, this.material);
      mesh.position.set(x, y, 0);
      this.group.add(mesh);
      return mesh;
    };
    make(body(), 0, 0);
    for (const side of [-1, 1]) {
      this.legs.push(make(limb(0.88, 0.1), side * 0.11, 0.97));
      this.arms.push(make(limb(1.15, 0.07), side * 0.27, 1.66));
    }
    const tool = new Mesh(mop(), this.material);
    tool.position.y = -1.1;
    tool.rotation.x = -0.5;
    this.arms[1].add(tool);
  }

  update(view: JanitorView | null, dt: number, seconds: number): void {
    const shown = view !== null && view[4] !== JANITOR_STATE.gone;
    if (shown && !this.built) this.build();
    const appearing = shown && !this.group.visible;
    this.group.visible = shown;
    if (!shown) return;
    const [x, y, z, yaw, state] = view;
    const { position, rotation } = this.group;
    const ease = appearing ? 1 : 1 - Math.exp(-CHASE * dt);
    const moved = Math.hypot(x - position.x, z - position.z) * ease;
    position.set(position.x + (x - position.x) * ease, y, position.z + (z - position.z) * ease);
    rotation.y += Math.atan2(Math.sin(yaw - rotation.y), Math.cos(yaw - rotation.y)) * ease;
    this.walked += moved;
    const hunting = state === JANITOR_STATE.hunting;
    const swing = Math.sin(this.walked * 2.6) * (hunting ? 0.75 : 0.4);
    this.legs.forEach((leg, i) => (leg.rotation.x = i ? -swing : swing));
    // Caçando, estica os braços pra frente e treme.
    this.arms.forEach((arm, i) => {
      arm.rotation.x = hunting ? 1.25 + Math.sin(seconds * 31 + i) * 0.06 : i ? swing * 0.5 : -swing * 0.5;
    });
    rotation.z = hunting ? Math.sin(seconds * 23) * 0.03 : Math.sin(seconds * 1.1) * 0.04;
  }
}
