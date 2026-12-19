import { DRIVER_SEAT, SEAT_COUNT, carCenter, leanOf, type Cabin, type Place } from './cabin';
import { DRIVE } from './driveConfig';
import type { Collider, PlayerState, World } from './types';

export const NO_DRIVER = -1;

/** Um carro do mapa, parado ou andando. */
export interface Car {
  x: number;
  y: number;
  z: number;
  yaw: number;
  /** Quem dirige, ou NO_DRIVER. */
  driver: number;
  height: number;
  cabin: Cabin;
  /** Um bit por banco ocupado. */
  taken: number;
  /** O que já estragou: os bits de ZONE, em carHull.ts. */
  damage: number;
}

const BODY = { half: 0.9, spread: 1.15 };

/** Três caixas em fila: com o carro torto, acompanham a diagonal. */
function boxesOf({ x, y, z, yaw, height }: Car, car: number): Collider[] {
  return [-BODY.spread, 0, BODY.spread].map((along) => {
    const [cx, cz] = [x - Math.sin(yaw) * along, z - Math.cos(yaw) * along];
    return { minX: cx - BODY.half, maxX: cx + BODY.half, minY: y, maxY: y + height, minZ: cz - BODY.half, maxZ: cz + BODY.half, car };
  });
}

/** Carro parado segura gente. Andando não: quem tá na frente é atropelado, e não empurrado. */
export function setCars(world: World, cars: Car[]): void {
  world.cars = cars;
  world.parked = cars.flatMap((car, i) => (car.driver === NO_DRIVER ? boxesOf(car, i) : []));
}

/** O meio do carro em que a pessoa está, contado a partir dela. */
export const centerOf = (p: Pick<PlayerState, 'x' | 'y' | 'z' | 'heading' | 'seat' | 'out'>, car: Car): Place => carCenter(p, p.heading, car.cabin, p.seat, leanOf(p.out));

/** O banco livre, começando pelo do motorista, ou -1. */
function freeSeat({ taken }: Car): number {
  for (let seat = DRIVER_SEAT; seat < SEAT_COUNT; seat++) if (!(taken & (1 << seat))) return seat;
  return -1;
}

/** O carro mais perto com banco livre, ou null. */
export function nearestCar(world: World, at: Place): { car: number; seat: number } | null {
  let best: { car: number; seat: number } | null = null;
  let near: number = DRIVE.boardReach;
  world.cars?.forEach((car, i) => {
    const distance = Math.hypot(car.x - at.x, car.z - at.z);
    const seat = freeSeat(car);
    if (seat < 0 || distance >= near || Math.abs(car.y - at.y) > 2) return;
    best = { car: i, seat };
    near = distance;
  });
  return best;
}
