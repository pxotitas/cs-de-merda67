import type { BufferGeometry } from 'three';
import { ITEMS, type ItemId } from '../kart/items';
import { chamferBox, convex, lathe } from '../pieces/geometry';
import { painted } from '../pieces/kit';
import type { Part } from '../pieces/types';
import { mergeParts } from './arenaMeshes';
import type { Color } from './palette';
import { weaponGeometry } from './weaponMesh';
import { weaponIndex } from '../sim/weapons';

type Dress = readonly [color: Color, ...shapes: BufferGeometry[]];
const dressed = (dresses: readonly Dress[]): Part[] => dresses.flatMap(([color, ...shapes]) => shapes.map((shape): Part => ({ geometry: painted(shape, color), material: 'palette' })));
const ball = (radius: number, sides = 8): BufferGeometry => lathe([[radius * 0.45, -radius], [radius * 0.92, -radius * 0.45], [radius, 0], [radius * 0.92, radius * 0.45], [radius * 0.45, radius]], sides);

/** Em metros, com a base em y = 0 e a frente pra -z. */
const MODELS: Record<ItemId, () => BufferGeometry> = {
  pimenta: () => mergeParts(dressed([
    ['vermelho', convex([[0, 0, 0.1], [0.05, 0.12, 0.08], [-0.05, 0.12, 0.08], [0.12, 0.38, 0], [-0.12, 0.38, 0], [0, 0.36, 0.13], [0, 0.36, -0.12], [0.1, 0.58, 0], [-0.1, 0.58, 0], [0, 0.6, 0.09], [0, 0.6, -0.09]])],
    ['verde', lathe([[0.1, 0.56], [0.12, 0.62], [0.03, 0.68]], 6), chamferBox(0.04, 0.16, 0.04, 0.01, 0.02, 0.66).rotateZ(-0.15)],
  ])),
  esterco: () => mergeParts(dressed([
    ['bronze escuro', lathe([[0.4, 0], [0.46, 0.1], [0.34, 0.2]], 9), lathe([[0.28, 0.16], [0.33, 0.26], [0.22, 0.36]], 9)],
    ['madeira', lathe([[0.17, 0.33], [0.2, 0.41], [0.04, 0.6]], 8)],
    ['branco', ...[-0.1, 0.1].map((x) => ball(0.06, 6).translate(x, 0.32, -0.26))],
    ['preto', ...[-0.1, 0.1].map((x) => ball(0.03, 5).translate(x, 0.32, -0.315))],
  ])),
  fardo: () => mergeParts([
    { geometry: lathe([[0.46, -0.36], [0.5, -0.3], [0.5, 0.3], [0.46, 0.36]], 10).rotateZ(Math.PI / 2).translate(0, 0.5, 0), material: 'hay' },
    ...dressed([['vermelho', ...[-0.18, 0.18].map((x) => lathe([[0.515, -0.03], [0.515, 0.03]], 10).rotateZ(Math.PI / 2).translate(x, 0.5, 0))]]),
  ]),
  galinha: () => mergeParts(dressed([
    ['branco', ball(0.3).scale(0.85, 0.85, 1.15).translate(0, 0.45, 0.02), ball(0.17).translate(0, 0.82, -0.26), convex([[-0.05, 0.5, 0.3], [0.05, 0.5, 0.3], [-0.12, 0.85, 0.52], [0.12, 0.85, 0.52], [0, 0.62, 0.5]]), ...[-1, 1].map((s) => chamferBox(0.07, 0.22, 0.34, 0.03, s * 0.27, 0.36, 0.04))],
    ['vermelho', chamferBox(0.04, 0.13, 0.2, 0.02, 0, 0.97, -0.26), chamferBox(0.05, 0.1, 0.04, 0.02, 0, 0.65, -0.41)],
    ['laranja', convex([[-0.05, 0.84, -0.4], [0.05, 0.84, -0.4], [0, 0.79, -0.4], [0, 0.81, -0.56]]), ...[-0.1, 0.1].flatMap((x) => [chamferBox(0.04, 0.22, 0.04, 0.01, x, 0, 0), chamferBox(0.12, 0.04, 0.16, 0.01, x, 0, -0.05)])],
    ['preto', ...[-0.14, 0.14].map((x) => ball(0.035, 5).translate(x, 0.87, -0.34))],
  ])),
  bombona: () => weaponGeometry(weaponIndex('bombona')).clone().scale(1.9, 1.9, 1.9),
  guarana: () => mergeParts(dressed([
    ['verde', lathe([[0.17, 0], [0.2, 0.05], [0.2, 0.5], [0.16, 0.56]], 9)],
    ['amarelo', lathe([[0.205, 0.16], [0.205, 0.36]], 9), convex([[-0.07, 0.6, 0], [0.07, 0.6, 0], [0, 0.78, 0.02], [0, 0.6, 0.05], [0, 0.6, -0.05]])],
    ['cinza', lathe([[0.15, 0.55], [0.15, 0.6]], 9)],
  ])),
  trovao: () => mergeParts([{ geometry: convex([[0.1, 0.8, 0.05], [-0.16, 0.36, 0.05], [0.02, 0.36, 0.05], [0.1, 0.8, -0.05], [-0.16, 0.36, -0.05], [0.02, 0.36, -0.05]]), material: 'lantern' }, { geometry: convex([[-0.04, 0.44, 0.05], [0.18, 0.44, 0.05], [-0.1, 0, 0.05], [-0.04, 0.44, -0.05], [0.18, 0.44, -0.05], [-0.1, 0, -0.05]]), material: 'lantern' }]),
};

const built = new Map<number, BufferGeometry>();

export function itemGeometry(kind: number): BufferGeometry {
  let geometry = built.get(kind);
  if (!geometry) {
    geometry = MODELS[ITEMS[kind].id]();
    built.set(kind, geometry);
  }
  return geometry;
}

/** Caixote de surpresa: moldura amarela e miolo aceso. */
export function boxGeometry(): BufferGeometry {
  const [size, bar] = [0.95, 0.13];
  const reach = (size - bar) / 2;
  const bars = [-1, 1].flatMap((a) => [-1, 1].flatMap((b) => [
    chamferBox(size, bar, bar, 0.03, 0, a * reach - bar / 2, b * reach),
    chamferBox(bar, size, bar, 0.03, a * reach, -size / 2, b * reach),
    chamferBox(bar, bar, size, 0.03, a * reach, b * reach - bar / 2, 0),
  ]));
  return mergeParts([
    ...bars.map((geometry): Part => ({ geometry: painted(geometry, 'amarelo'), material: 'palette' })),
    { geometry: chamferBox(0.52, 0.52, 0.52, 0.1, 0, -0.26), material: 'lantern' },
  ]);
}
