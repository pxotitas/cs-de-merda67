import type { BufferGeometry } from 'three';
import { chamferBox, convex, lathe } from '../pieces/geometry';
import { painted } from '../pieces/kit';
import { WEAPONS } from '../sim/weapons';
import type { Color } from './palette';
import { Mesher } from './mesher';
import { SUN_DIRECTION } from './sun';
import { plate } from './weaponParts';
import { weaponGeometry } from './weaponMesh';

type Point = [x: number, y: number, z: number];
/** Cor e formas. A frente é -z. */
type Dress = [color: Color, ...shapes: BufferGeometry[]];

/** Retângulo estufado no meio e fino na borda, com a marca do garfo em volta. */
function pastel(): Dress[] {
  const [w, d] = [0.13, 0.2];
  const ring = (grow: number, y: number): Point[] => [-1, 1].flatMap((x) => [-1, 1].map((z): Point => [x * w * grow, y, z * d * grow]));
  const teeth = (count: number, at: (t: number) => Point, size: Point) =>
    Array.from({ length: count }, (_, i) => chamferBox(...size, 0.01, ...at((i + 0.5) / count - 0.5)));
  const alongX = (z: number) => teeth(7, (t) => [t * w * 2, -0.011, z], [0.02, 0.022, 0.045]);
  const alongZ = (x: number) => teeth(11, (t) => [x, -0.011, t * d * 2], [0.045, 0.022, 0.02]);
  return [
    ['fritura', convex([...ring(0.84, 0.028), ...ring(0.56, 0.06), ...ring(0.84, -0.028), ...ring(0.56, -0.06)])],
    ['fritura clara', chamferBox(w * 2, 0.016, d * 2, 0.005, 0, -0.008)],
    ['fritura escura', ...[-d, d].flatMap(alongX), ...[-w, w].flatMap(alongZ)],
    ['fritura clara', ...[[0.03, 0.06, 0.05], [-0.05, 0.055, -0.04], [0.02, 0.058, -0.09], [-0.02, -0.06, 0.04]].map(([x, y, z]) => lathe([[0.02, -0.008], [0.026, 0], [0.012, 0.012]], 6).translate(x, y, z))],
  ];
}

const pointing = (profile: [radius: number, z: number][], sides = 8) => lathe(profile, sides).rotateX(-Math.PI / 2);

function rocket(): Dress[] {
  const fin = () => plate(0.012, [[0.06, 0.04], [0.2, 0.13], [0.24, 0.13], [0.2, 0.04]]);
  return [
    ['vermelho', pointing([[0.05, -0.2], [0.055, 0.12]])],
    ['branco', pointing([[0.056, 0.12], [0.042, 0.2], [0.006, 0.28]])],
    ['amarelo', pointing([[0.058, 0.06], [0.058, 0.09]]), pointing([[0.058, -0.12], [0.058, -0.09]])],
    ['azul', ...[0, 1, 2, 3].map((i) => fin().rotateZ((i * Math.PI) / 2))],
    ['grafite', pointing([[0.048, -0.24], [0.034, -0.2]])],
    ['laranja', pointing([[0.004, -0.44], [0.034, -0.3], [0.026, -0.24]], 6)],
  ];
}

function arrow(): Dress[] {
  const vane = () => plate(0.005, [[0.2, 0.006], [0.23, 0.04], [0.32, 0.04], [0.3, 0.006]]);
  return [
    ['madeira', pointing([[0.009, -0.32], [0.009, 0.26]], 6)],
    ['ferro', pointing([[0.03, 0.24], [0.002, 0.35]], 4)],
    ['laranja', ...[0, 1, 2].map((i) => vane().rotateZ((i * Math.PI * 2) / 3))],
  ];
}

const FLYING: Record<string, () => Dress[]> = { pasteleira: pastel, rojao: rocket, arco: arrow };
const cache = new Map<number, BufferGeometry>();

/** O que sai voando da arma. Granada, faca e bugiganga voam elas mesmas. */
export function flyingGeometry(weapon: number): BufferGeometry {
  const dress = FLYING[WEAPONS[weapon].id];
  if (!dress) return weaponGeometry(weapon);
  let geometry = cache.get(weapon);
  if (geometry) return geometry;
  const mesher = new Mesher({ sun: SUN_DIRECTION });
  for (const [color, ...shapes] of dress()) {
    for (const shape of shapes) mesher.add({ geometry: painted(shape, color), material: 'palette' }, { tint: 1, shadeFrom: null });
  }
  geometry = mesher.build()[0].geometry;
  cache.set(weapon, geometry);
  return geometry;
}
