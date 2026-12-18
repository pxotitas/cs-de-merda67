import { Group, Mesh, type BufferGeometry, type ShaderMaterial } from 'three';
import { chamferBox, lathe } from '../pieces/geometry';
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
  guaraná: () => [
    { geometry: lathe([[0.1, 0], [0.13, 0.04], [0.13, 0.34], [0.1, 0.38]], 10, 1 / 0.38), material: 'guarana' },
    { geometry: lathe([[0.1, 0.375], [0.1, 0.395]], 10, PIXELS), material: 'gun_metal' },
  ],
  pão: () => [
    { geometry: chamferBox(0.5, 0.18, 0.22, 0.08), material: 'coxinha' },
    ...[-0.14, 0, 0.14].map((x): Part => ({ geometry: chamferBox(0.04, 0.02, 0.18, 0.01, x, 0.175), material: 'burlap' })),
  ],
  maçã: () => [
    { geometry: lathe([[0.07, 0], [0.15, 0.07], [0.15, 0.18], [0.06, 0.25]], 8, PIXELS), material: 'wool_red' },
    { geometry: chamferBox(0.03, 0.09, 0.03, 0.01, 0, 0.24), material: 'dark_planks' },
    { geometry: chamferBox(0.1, 0.02, 0.05, 0.01, 0.06, 0.28), material: 'leaves' },
  ],
  espetinho: () => [
    { geometry: chamferBox(0.025, 0.56, 0.025, 0.005), material: 'oak_planks' },
    ...[0.14, 0.27, 0.4].map((y, i): Part => ({ geometry: chamferBox(0.16, 0.11, 0.14, 0.03, 0, y), material: i === 1 ? 'leaves' : 'clay' })),
  ],
  coco: () => [
    { geometry: lathe([[0.08, 0], [0.18, 0.08], [0.18, 0.2], [0.1, 0.28]], 8, PIXELS), material: 'leaves' },
    { geometry: lathe([[0.09, 0.275], [0.09, 0.29]], 8, PIXELS), material: 'wool_white' },
    { geometry: chamferBox(0.025, 0.2, 0.025, 0.005, 0.04, 0.28), material: 'plastic_orange' },
  ],
  queijo: () => [
    { geometry: chamferBox(0.36, 0.18, 0.26, 0.04), material: 'hay' },
    { geometry: chamferBox(0.38, 0.03, 0.28, 0.01), material: 'wool_red' },
  ],
  sanduíche: () => [
    { geometry: chamferBox(0.34, 0.06, 0.34, 0.03), material: 'burlap' },
    { geometry: chamferBox(0.38, 0.04, 0.36, 0.01, 0, 0.06), material: 'leaves' },
    { geometry: chamferBox(0.36, 0.04, 0.36, 0.01, 0, 0.1), material: 'plastic_yellow' },
    { geometry: chamferBox(0.34, 0.08, 0.34, 0.05, 0, 0.14), material: 'burlap' },
  ],
  café: () => [
    { geometry: lathe([[0.08, 0], [0.12, 0.28]], 8, PIXELS), material: 'wool_white' },
    { geometry: lathe([[0.13, 0.28], [0.12, 0.32]], 8, PIXELS), material: 'dark_planks' },
    { geometry: lathe([[0.105, 0.09], [0.117, 0.2]], 8, PIXELS), material: 'clay' },
  ],
  peixe: () => [
    { geometry: chamferBox(0.42, 0.2, 0.1, 0.04), material: 'plastic_blue' },
    { geometry: chamferBox(0.1, 0.28, 0.06, 0.03, 0.26, -0.04), material: 'plastic_orange' },
  ],
  picolé: () => [
    { geometry: chamferBox(0.05, 0.16, 0.03, 0.01), material: 'oak_planks' },
    { geometry: chamferBox(0.2, 0.32, 0.1, 0.05, 0, 0.14), material: 'wool_red' },
  ],
  abóbora: () => [
    { geometry: lathe([[0.1, 0], [0.22, 0.07], [0.22, 0.2], [0.1, 0.28]], 8, PIXELS), material: 'plastic_orange' },
    { geometry: chamferBox(0.05, 0.09, 0.05, 0.01, 0, 0.27), material: 'leaves' },
  ],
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
