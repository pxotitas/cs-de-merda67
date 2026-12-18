import { Group, Mesh, type ShaderMaterial } from 'three';
import { lathe } from '../pieces/geometry';
import type { Part } from '../pieces/types';
import type { Snack, SnackKind } from '../sim/snacks';
import { Mesher } from './mesher';
import { SUN_DIRECTION } from './sun';

const PIXELS = 4;
const SPIN = 1.6;
const BOB = 0.05;
const LIFT = 0.16;

const MODELS: Record<SnackKind, () => Part[]> = {
  coxinha: () => [
    { geometry: lathe([[0.1, 0], [0.19, 0.06], [0.2, 0.15], [0.12, 0.27], [0.03, 0.42]], 8, PIXELS), material: 'coxinha' },
  ],
  guarana: () => [
    { geometry: lathe([[0.1, 0], [0.13, 0.04], [0.13, 0.34], [0.1, 0.38]], 10, 1 / 0.38), material: 'guarana' },
    { geometry: lathe([[0.1, 0.375], [0.1, 0.395]], 10, PIXELS), material: 'gun_metal' },
  ],
};

function geometryOf(kind: SnackKind) {
  const mesher = new Mesher({ sun: SUN_DIRECTION });
  for (const part of MODELS[kind]()) mesher.add(part, { tint: 1, shadeFrom: null });
  return mesher.build()[0].geometry;
}

/** Comidas flutuando no lugar, girando. As que foram comidas somem até voltar. */
export class SnackMeshes {
  readonly group = new Group();
  private snacks: readonly Snack[] = [];
  private readonly geometry = { coxinha: geometryOf('coxinha'), guarana: geometryOf('guarana') };

  constructor(private readonly material: ShaderMaterial) {}

  set(snacks: readonly Snack[]): void {
    this.snacks = snacks;
    this.group.clear();
    for (const { kind, at } of snacks) {
      const mesh = new Mesh(this.geometry[kind], this.material);
      mesh.position.set(...at);
      this.group.add(mesh);
    }
  }

  /** taken: um bit por comida já comida. */
  update(taken: number, seconds: number): void {
    this.group.children.forEach((mesh, i) => {
      mesh.visible = (taken & (1 << i)) === 0;
      mesh.rotation.y = seconds * SPIN + i;
      mesh.position.y = this.snacks[i].at[1] + LIFT + Math.sin(seconds * 2 + i) * BOB;
    });
  }
}
