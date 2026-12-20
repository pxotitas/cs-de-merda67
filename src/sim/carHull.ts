import type { Car } from './cars';
import type { Ray } from './hitscan';
import type { World } from './types';

/** Partes do carro que uma bala acha. As oito primeiras também são os bits de Car.damage. */
export const ZONE = { tires: 0, windshield: 4, rearGlass: 5, leftGlass: 6, rightGlass: 7, engine: 8, body: 9 } as const;
export const TIRES = 4;
const SILL_HEIGHT = 0.24;
const BODY_HALF = 0.87;
const TIRE = { half: 0.31, inner: 0.6, outer: 0.89 };
/** Colunas da cabine e beirada do teto: a lata em volta do vidro. */
const PILLAR = 0.1;
const ROOF = 0.1;

export const isGlass = (zone: number): boolean => zone >= ZONE.windshield && zone <= ZONE.rightGlass;
export const isTire = (zone: number): boolean => zone < TIRES;
export const isBroken = ({ damage }: Pick<Car, 'damage'>, zone: number): boolean => (damage & (1 << zone)) > 0;
export const poppedTires = ({ damage }: Pick<Car, 'damage'>): number => [0, 1, 2, 3].filter((tire) => damage & (1 << tire)).length;
/** Roda de qual lado: -1 na esquerda, 1 na direita. As duas primeiras são as da frente. */
export const tireSide = (tire: number): number => (tire % 2 === 0 ? -1 : 1);

type Axis = 0 | 1 | 2;
interface Crossing {
  near: number;
  far: number;
  /** Eixo e lado da face de entrada e da de saída. */
  entry: [Axis, number];
  exit: [Axis, number];
}

/** Por onde o raio entra e sai de uma caixa. near é negativo quando ele nasce dentro. */
function cross(from: readonly number[], way: readonly number[], low: readonly number[], high: readonly number[]): Crossing | null {
  const found: Crossing = { near: -Infinity, far: Infinity, entry: [0, 1], exit: [0, 1] };
  for (const axis of [0, 1, 2] as const) {
    if (Math.abs(way[axis]) < 1e-9) {
      if (from[axis] < low[axis] || from[axis] > high[axis]) return null;
      continue;
    }
    const ahead = Math.sign(way[axis]);
    const [enter, leave] = ahead > 0 ? [low[axis], high[axis]] : [high[axis], low[axis]];
    const [near, far] = [(enter - from[axis]) / way[axis], (leave - from[axis]) / way[axis]];
    if (near > found.near) Object.assign(found, { near, entry: [axis, -ahead] });
    if (far < found.far) Object.assign(found, { far, exit: [axis, ahead] });
  }
  return found.near <= found.far && found.far >= 0 ? found : null;
}

const paneOf = ([axis, side]: [Axis, number]): number => (axis === 1 ? ZONE.body : axis === 2 ? (side < 0 ? ZONE.windshield : ZONE.rearGlass) : side < 0 ? ZONE.leftGlass : ZONE.rightGlass);

export interface CarHit {
  distance: number;
  car: number;
  zone: number;
}

/** A primeira coisa dura deste carro no caminho. Vidro quebrado deixa passar, e sight olha através do inteiro também. */
function hitCar(car: Car, ray: Ray, limit: number, sight: boolean): Omit<CarHit, 'car'> | null {
  const { cabin, yaw } = car;
  const [sin, cos] = [Math.sin(yaw), Math.cos(yaw)];
  const [x, z] = [ray.x - car.x, ray.z - car.z];
  // Direita, cima e trás do carro.
  const from = [x * cos - z * sin, ray.y - car.y, x * sin + z * cos];
  const way = [ray.dx * cos - ray.dz * sin, ray.dy, ray.dx * sin + ray.dz * cos];
  const { belt, roof, half, front, back, length, axles } = cabin;
  if (!cross(from, way, [-1, 0, -length], [1, roof, length])) return null;

  let best: Omit<CarHit, 'car'> | null = null;
  const offer = (distance: number, zone: number) => {
    if (distance >= 0 && distance < (best?.distance ?? limit)) best = { distance, zone };
  };
  for (let tire = 0; tire < TIRES; tire++) {
    const axle = axles[tire >> 1];
    const [inner, outer] = [TIRE.inner * tireSide(tire), TIRE.outer * tireSide(tire)];
    const found = cross(from, way, [Math.min(inner, outer), 0, axle - TIRE.half], [Math.max(inner, outer), TIRE.half * 2, axle + TIRE.half]);
    if (found) offer(found.near, ZONE.tires + tire);
  }
  const shell = cross(from, way, [-BODY_HALF, SILL_HEIGHT, -length], [BODY_HALF, belt, length]);
  if (shell) offer(shell.near, from[2] + way[2] * shell.near < front ? ZONE.engine : ZONE.body);

  const room = cross(from, way, [-half, belt, front], [half, roof, back]);
  if (!room) return best;
  for (const [distance, face] of [[room.near, room.entry], [room.far, room.exit]] as const) {
    const at = (axis: Axis) => from[axis] + way[axis] * distance;
    const along = face[0] === 0 ? Math.min(at(2) - front, back - at(2)) : half - Math.abs(at(0));
    const pane = along < PILLAR || at(1) > roof - ROOF ? ZONE.body : paneOf(face);
    // Quem sai por baixo entra na lataria, que já foi contada.
    if (face[0] === 1 && face[1] < 0) continue;
    if (isGlass(pane) && (sight || isBroken(car, pane))) continue;
    offer(distance, pane);
  }
  return best;
}

/** own: o carro de quem atira, que nunca fica na frente da própria bala. */
export function traceCars({ cars }: World, ray: Ray, limit: number, own = -1, sight = false): CarHit | null {
  let best: CarHit | null = null;
  cars?.forEach((car, i) => {
    if (i === own) return;
    const found = hitCar(car, ray, best?.distance ?? limit, sight);
    if (found) best = { ...found, car: i };
  });
  return best;
}
