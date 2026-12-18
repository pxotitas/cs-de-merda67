import { Group, Mesh, type BufferGeometry, type ShaderMaterial } from 'three';
import { chamferBox, lathe } from '../pieces/geometry';
import { kitGeometry, type KitModel } from '../pieces/kit';
import type { Part } from '../pieces/types';
import type { Snack, SnackKind } from '../sim/snacks';
import { Mesher } from './mesher';
import { SUN_DIRECTION } from './sun';

const PIXELS = 4;
const SPIN = 1.6;
const BOB = 0.05;
const LIFT = 0.16;

const ready = (model: KitModel): Part[] => [{ geometry: kitGeometry(model), material: 'palette' }];

const MODELS: Record<SnackKind, () => Part[]> = {
  coxinha: () => [
    { geometry: lathe([[0.1, 0], [0.19, 0.06], [0.2, 0.15], [0.12, 0.27], [0.03, 0.42]], 8, PIXELS), material: 'coxinha' },
  ],
  guaraná: () => [
    { geometry: lathe([[0.1, 0], [0.13, 0.04], [0.13, 0.34], [0.1, 0.38]], 10, 1 / 0.38), material: 'guarana' },
    { geometry: lathe([[0.1, 0.375], [0.1, 0.395]], 10, PIXELS), material: 'gun_metal' },
  ],
  pão: () => ready('baguete'),
  maçã: () => ready('maca'),
  espetinho: () => ready('espetinho'),
  coco: () => [
    { geometry: lathe([[0.08, 0], [0.18, 0.08], [0.18, 0.2], [0.1, 0.28]], 8, PIXELS), material: 'leaves' },
    { geometry: lathe([[0.09, 0.275], [0.09, 0.29]], 8, PIXELS), material: 'wool_white' },
    { geometry: chamferBox(0.025, 0.2, 0.025, 0.005, 0.04, 0.28), material: 'plastic_orange' },
  ],
  queijo: () => ready('queijo'),
  sanduíche: () => ready('sanduiche'),
  café: () => ready('cafe'),
  peixe: () => ready('peixe'),
  picolé: () => ready('picole'),
  abóbora: () => ready('abobora-inteira'),
};

const geometries = new Map<SnackKind, BufferGeometry>();

function geometryOf(kind: SnackKind): BufferGeometry {
  const known = geometries.get(kind);
  if (known) return known;
  const mesher = new Mesher({ sun: SUN_DIRECTION });
  for (const part of MODELS[kind]()) mesher.add(part, { tint: 1, shadeFrom: null });
  const { geometry } = mesher.build()[0];
  geometries.set(kind, geometry);
  return geometry;
}

/** Comidas flutuando no lugar, girando. As que foram comidas somem até voltar. */
export class SnackMeshes {
  readonly group = new Group();
  private snacks: readonly Snack[] = [];

  constructor(private readonly material: ShaderMaterial) {}

  set(snacks: readonly Snack[]): void {
    this.snacks = snacks;
    this.group.clear();
    for (const { kind, at } of snacks) {
      const mesh = new Mesh(geometryOf(kind), this.material);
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
