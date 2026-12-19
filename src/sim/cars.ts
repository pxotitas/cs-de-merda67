import { DRIVE } from './driveConfig';
import type { Collider, World } from './types';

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
}

const BODY = { half: 0.9, spread: 1.15 };

/** Três caixas em fila: com o carro torto, acompanham a diagonal. */
function boxesOf({ x, y, z, yaw, height }: Car, car: number): Collider[] {
  return [-BODY.spread, 0, BODY.spread].map((along) => {
    const [cx, cz] = [x - Math.sin(yaw) * along, z - Math.cos(yaw) * along];
    return { minX: cx - BODY.half, maxX: cx + BODY.half, minY: y, maxY: y + height, minZ: cz - BODY.half, maxZ: cz + BODY.half, car };
  });
}

/** Carro parado segura gente e bala. Andando não: quem tá na frente é atropelado, e não empurrado. */
export function setCars(world: World, cars: Car[]): void {
  world.cars = cars;
  world.parked = cars.flatMap((car, i) => (car.driver === NO_DRIVER ? boxesOf(car, i) : []));
}

/** Quanto os pés de quem dirige ficam acima do chão. */
export const liftOf = (car: Car | undefined): number => (car ? car.height - DRIVE.seat : DRIVE.kartSeat);

/** O carro vazio mais perto que dá pra pegar, ou -1. */
export function nearestCar(world: World, at: { x: number; y: number; z: number }): number {
  let best = -1;
  let near: number = DRIVE.boardReach;
  world.cars?.forEach((car, i) => {
    const distance = Math.hypot(car.x - at.x, car.z - at.z);
    if (car.driver !== NO_DRIVER || distance >= near || Math.abs(car.y - at.y) > 2) return;
    best = i;
    near = distance;
  });
  return best;
}
