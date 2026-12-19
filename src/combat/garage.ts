import { carsOf } from '../map/parking';
import type { GameMap } from '../map/types';
import type { PackedCar } from '../net/protocol';
import { NO_DRIVER, liftOf, setCars, type Car } from '../sim/cars';
import { TICK_RATE } from '../sim/config';
import { DRIVE } from '../sim/driveConfig';
import type { PlayerState, World } from '../sim/types';
import { weaponIndex } from '../sim/weapons';
import { shove, type Point } from './blast';
import type { Fighter, Referee, Verdict } from './referee';

export const RUN_OVER = weaponIndex('atropelo');

const TRAMPLE = {
  /** Abaixo desta velocidade só empurra. */
  from: 3.5,
  damage: 1.1,
  halfWidth: 1.15,
  halfLength: 2.35,
  height: 1.7,
  /** Ticks até poder pegar a mesma pessoa de novo. */
  again: 35,
  push: 0.75,
};
/** Abandonado longe da vaga, volta sozinho. */
const BACK_TICKS = 50 * TICK_RATE;
const LONELY = 12;
const AWAY = 1;
/** Quanto do susto da batida passa pro outro carro. */
const BUMP = 0.6;
const round = (n: number) => Math.round(n * 1e3) / 1e3;

/** O carro de frente pro atropelado: quanto à frente e quanto pro lado. */
function aside(car: Point & { heading: number }, at: Point): { ahead: number; side: number } {
  const [dx, dz] = [at.x - car.x, at.z - car.z];
  return { ahead: -dx * Math.sin(car.heading) - dz * Math.cos(car.heading), side: dx * Math.cos(car.heading) - dz * Math.sin(car.heading) };
}

/** Os carros do mapa: quem dirige, onde estacionou e quem tava na frente. Só o host usa. */
export class Garage {
  private readonly homes: readonly Car[];
  private cars: Car[];
  private readonly leftAt: number[];
  private readonly struck = new Map<number, number>();

  constructor(private readonly map: GameMap, private readonly world: World) {
    this.homes = carsOf(map);
    this.cars = this.homes.map((car) => ({ ...car }));
    this.leftAt = this.homes.map(() => 0);
    setCars(world, this.cars);
  }

  /** Round novo: todo carro na vaga. */
  reset(): void {
    this.cars = this.homes.map((car) => ({ ...car }));
    setCars(this.world, this.cars);
  }

  /** Logo depois do tick de cada um, pra dois não pegarem o mesmo carro. */
  follow(id: number, body: PlayerState | null, tick: number): void {
    let parked = false;
    this.cars.forEach((car, i) => {
      if (body?.ride === i) {
        parked ||= car.driver !== id;
        Object.assign(car, { x: body.x, y: body.y - liftOf(car), z: body.z, yaw: body.heading, driver: id });
      } else if (car.driver === id) {
        car.driver = NO_DRIVER;
        this.leftAt[i] = tick;
        parked = true;
      }
    });
    if (parked) setCars(this.world, this.cars);
  }

  /** Devolve os pontos da lataria que estão batendo em alguma coisa, com quem dirige. */
  noses(drivers: readonly Fighter[]): { at: Point; driver: number }[] {
    return drivers.flatMap(({ id, body }) => {
      if (!body || !this.cars[body.ride] || Math.hypot(body.vx, body.vz) < 1.5) return [];
      return [DRIVE.axle * 1.3, -DRIVE.axle * 1.3].map((along) => ({
        driver: id,
        at: { x: body.x - Math.sin(body.heading) * along, y: body.y - liftOf(this.cars[body.ride]) + 0.5, z: body.z - Math.cos(body.heading) * along },
      }));
    });
  }

  step(tick: number, fighters: readonly Fighter[], referee: Referee): Pick<Verdict, 'hits' | 'kills'> {
    const outcome: Pick<Verdict, 'hits' | 'kills'> = { hits: [], kills: [] };
    const drivers = fighters.filter(({ body }) => body && this.cars[body.ride]);
    for (const driver of drivers) this.trample(driver, fighters, outcome, referee, tick);
    drivers.forEach((one, i) => drivers.slice(i + 1).forEach((other) => this.crash(one.body!, other.body!)));
    this.sendBack(tick, fighters);
    return outcome;
  }

  private trample(driver: Fighter, fighters: readonly Fighter[], outcome: Pick<Verdict, 'hits' | 'kills'>, referee: Referee, tick: number): void {
    const car = driver.body!;
    const speed = Math.hypot(car.vx, car.vz);
    const base = car.y - liftOf(this.cars[car.ride]);
    if (speed < TRAMPLE.from) return;
    for (const victim of fighters) {
      const { id, body, combat, team } = victim;
      if (!body || id === driver.id || combat.health <= 0 || this.cars[body.ride]) continue;
      const { ahead, side } = aside(car, body);
      if (Math.abs(ahead) > TRAMPLE.halfLength || Math.abs(side) > TRAMPLE.halfWidth || Math.abs(body.y - base) > TRAMPLE.height) continue;
      if (tick < (this.struck.get(id) ?? 0)) continue;
      this.struck.set(id, tick + TRAMPLE.again);
      body.sitting = -1;
      const [fx, fz] = [car.vx / speed, car.vz / speed];
      shove(body, { x: fx, y: 0.5, z: fz }, speed * TRAMPLE.push);
      if (team !== driver.team) referee.hurt(outcome, driver.id, victim, speed * speed * TRAMPLE.damage, RUN_OVER, false, tick);
    }
  }

  /** Dois carros batendo: cada um sai pro seu lado. */
  private crash(a: PlayerState, b: PlayerState): void {
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const gap = Math.hypot(dx, dz) || 1;
    const deep = DRIVE.radius * 2.4 - gap;
    if (deep <= 0 || Math.abs(a.y - b.y) > 1.5) return;
    const [nx, nz] = [dx / gap, dz / gap];
    a.x -= (nx * deep) / 2;
    a.z -= (nz * deep) / 2;
    b.x += (nx * deep) / 2;
    b.z += (nz * deep) / 2;
    const closing = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
    if (closing <= 0) return;
    a.vx -= nx * closing * BUMP;
    a.vz -= nz * closing * BUMP;
    b.vx += nx * closing * BUMP;
    b.vz += nz * closing * BUMP;
  }

  private sendBack(tick: number, fighters: readonly Fighter[]): void {
    let moved = false;
    this.cars.forEach((car, i) => {
      if (car.driver !== NO_DRIVER) return;
      const home = this.homes[i];
      const near = (at: Point, reach: number) => fighters.some(({ body }) => body && Math.hypot(body.x - at.x, body.z - at.z) < reach);
      const lost = car.y < this.map.voidY;
      if (Math.hypot(car.x - home.x, car.z - home.z) < AWAY && !lost) return;
      if (!lost && (tick - this.leftAt[i] < BACK_TICKS || near(car, LONELY))) return;
      if (near(home, 3)) return;
      this.cars[i] = { ...home };
      moved = true;
    });
    if (moved) setCars(this.world, this.cars);
  }

  /** Só o que saiu da vaga viaja. */
  pack(): PackedCar[] {
    return this.cars.flatMap(({ x, y, z, yaw, driver }, i): PackedCar[] => {
      const home = this.homes[i];
      const there = driver === NO_DRIVER && x === home.x && z === home.z && yaw === home.yaw;
      return there ? [] : [[i, round(x), round(y), round(z), round(yaw), driver + 1]];
    });
  }
}

/** Do lado do convidado: os carros como o host contou. */
export function unpackCars(homes: readonly Car[], packed: readonly PackedCar[]): Car[] {
  const cars = homes.map((car) => ({ ...car }));
  for (const [i, x, y, z, yaw, driver] of packed) if (cars[i]) Object.assign(cars[i], { x, y, z, yaw, driver: driver - 1 });
  return cars;
}
