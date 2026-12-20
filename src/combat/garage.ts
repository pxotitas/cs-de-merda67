import { carsOf } from '../map/parking';
import type { GameMap } from '../map/types';
import type { PackedCar } from '../net/protocol';
import { DRIVER_SEAT } from '../sim/cabin';
import { followCar } from '../sim/carRide';
import { ZONE, isGlass, isTire, traceCars } from '../sim/carHull';
import { NO_DRIVER, centerOf, setCars, type Car } from '../sim/cars';
import { COMBAT } from '../sim/config';
import { damageOf, type Shot } from '../sim/combat';
import { TICK_RATE } from '../sim/config';
import { DRIVE } from '../sim/driveConfig';
import type { PlayerState, World } from '../sim/types';
import { weaponIndex } from '../sim/weapons';
import { shove, type Point } from './blast';
import type { ShotEnd } from './events';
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
/** Quanto cada parte aguenta. Vidro vai no primeiro toque. */
const TOUGH = { tire: 45, engine: 420 };
/** Bala no motor vale inteira, e no resto da lata quase nada. */
const PLATE = 0.25;
/** Folga entre onde a bala parou e a lata. */
const TOUCH = 0.03;
/** Guarda onde cada carro estava, pra conferir tiro no instante em que o atirador via. */
const KEEP_TICKS = Math.ceil(COMBAT.maxRewind * TICK_RATE) + 1;
type Wheels = Pick<Point, 'x' | 'z'>;
const round = (n: number) => Math.round(n * 1e3) / 1e3;

const freshWear = () => ({ tires: [TOUGH.tire, TOUGH.tire, TOUGH.tire, TOUGH.tire], engine: TOUGH.engine });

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
  private wear: { tires: number[]; engine: number }[];
  private readonly seatOf = new Map<number, { car: number; seat: number }>();
  private now = 0;
  private past: { tick: number; cars: Car[] }[] = [];

  constructor(private readonly map: GameMap, private readonly world: World) {
    this.homes = carsOf(map);
    this.cars = this.homes.map((car) => ({ ...car }));
    this.leftAt = this.homes.map(() => 0);
    this.wear = this.homes.map(freshWear);
    setCars(world, this.cars);
  }

  /** Round novo: todo carro na vaga. */
  reset(): void {
    this.cars = this.homes.map((car) => ({ ...car }));
    this.wear = this.homes.map(freshWear);
    setCars(this.world, this.cars);
  }

  /** Logo depois do tick de cada um, pra dois não pegarem o mesmo carro. */
  follow(id: number, body: PlayerState | null, tick: number): void {
    let parked = false;
    this.cars.forEach((car, i) => {
      const inside = body?.ride === i;
      const seat = inside ? 1 << body.seat : 0;
      // Quem trocou de lugar ou saiu libera o banco antigo.
      const mine = this.seatOf.get(id);
      if (mine?.car === i && mine.seat !== seat) car.taken &= ~mine.seat;
      if (inside) {
        car.taken |= seat;
        this.seatOf.set(id, { car: i, seat });
      } else if (mine?.car === i) this.seatOf.delete(id);
      if (inside && body.seat === DRIVER_SEAT) {
        parked ||= car.driver !== id;
        Object.assign(car, { ...centerOf(body, car), yaw: body.heading, driver: id });
      } else if (car.driver === id) {
        car.driver = NO_DRIVER;
        this.leftAt[i] = tick;
        parked = true;
      }
    });
    if (parked) setCars(this.world, this.cars);
  }

  /** Depois que todos os motoristas andaram: leva os caronas junto e anota onde cada carro está. */
  carry(fighters: readonly Fighter[], tick: number): void {
    for (const { body } of fighters) {
      const car = body && this.cars[body.ride];
      if (car && body.seat !== DRIVER_SEAT) followCar(body, car);
    }
    this.past.push({ tick, cars: this.cars.map((car) => ({ ...car })) });
    if (this.past.length > KEEP_TICKS) this.past.shift();
  }

  /** Faz a conta com os carros onde estavam no tick que o atirador via. */
  rewound<T>(seen: number, tick: number, check: () => T): T {
    const moment = Math.round(Math.max(tick - COMBAT.maxRewind * TICK_RATE, Math.min(tick, seen)));
    const then = this.past.find((one) => one.tick >= moment);
    if (!then) return check();
    // O estrago é sempre o de agora.
    this.world.cars = then.cars.map((car, i) => ({ ...car, damage: this.cars[i].damage }));
    const result = check();
    this.world.cars = this.cars;
    return result;
  }

  /** Bala que parou num carro: fura pneu, estoura vidro ou castiga o motor. */
  strike(shooter: Fighter, shot: Shot, ends: readonly ShotEnd[], seen: number, tick: number): void {
    const damage = damageOf(shot, 'chest', 0);
    this.rewound(seen, tick, () => ends.map((end, i) => {
      if (end.surface !== 'wall') return null;
      const ray = shot.rays[i];
      const reach = Math.hypot(end.x - ray.x, end.y - ray.y, end.z - ray.z);
      const hit = traceCars(this.world, ray, reach + TOUCH, shooter.body?.ride);
      return hit && hit.distance > reach - TOUCH ? hit : null;
    })).forEach((hit) => hit && this.hurt(hit.car, hit.zone, damage));
  }

  private hurt(index: number, zone: number, damage: number): void {
    const car = this.cars[index];
    const wear = this.wear[index];
    if (isGlass(zone)) car.damage |= 1 << zone;
    else if (isTire(zone)) {
      wear.tires[zone] -= damage;
      if (wear.tires[zone] <= 0) car.damage |= 1 << zone;
    } else {
      wear.engine -= damage * (zone === ZONE.engine ? 1 : PLATE);
      if (wear.engine <= 0) car.damage |= 1 << ZONE.engine;
    }
    this.leftAt[index] = Math.max(this.leftAt[index], this.now);
  }

  /** Explosão do lado: leva os vidros e machuca o motor. */
  blast(at: Point, radius: number, damage: number): void {
    this.cars.forEach((car, i) => {
      const gap = Math.max(0, Math.hypot(car.x - at.x, car.y + 0.6 - at.y, car.z - at.z) - 1);
      if (gap > radius) return;
      for (let zone = 0; zone <= ZONE.engine; zone++) if (isGlass(zone)) this.hurt(i, zone, damage);
      this.hurt(i, ZONE.engine, damage * (1 - gap / radius));
    });
  }

  /** Devolve os pontos da lataria que estão batendo em alguma coisa, com quem dirige. */
  noses(fighters: readonly Fighter[]): { at: Point; driver: number; way: Wheels }[] {
    return fighters.flatMap(({ id, body }) => {
      const car = body && this.cars[body.ride];
      if (!car || body.seat !== DRIVER_SEAT || Math.hypot(body.vx, body.vz) < 1.5) return [];
      return [DRIVE.axle * 1.3, -DRIVE.axle * 1.3].map((along) => ({
        driver: id,
        way: { x: body.vx, z: body.vz },
        at: { x: car.x - Math.sin(car.yaw) * along, y: car.y + 0.5, z: car.z - Math.cos(car.yaw) * along },
      }));
    });
  }

  step(tick: number, fighters: readonly Fighter[], referee: Referee): Pick<Verdict, 'hits' | 'kills'> {
    const outcome: Pick<Verdict, 'hits' | 'kills'> = { hits: [], kills: [] };
    this.now = tick;
    const drivers = fighters.filter(({ body }) => body && body.seat === DRIVER_SEAT && this.cars[body.ride]);
    for (const driver of drivers) this.trample(driver, fighters, outcome, referee, tick);
    drivers.forEach((one, i) => drivers.slice(i + 1).forEach((other) => this.crash(one.body!, other.body!)));
    this.sendBack(tick, fighters);
    return outcome;
  }

  private trample(driver: Fighter, fighters: readonly Fighter[], outcome: Pick<Verdict, 'hits' | 'kills'>, referee: Referee, tick: number): void {
    const { vx, vz, heading, ride } = driver.body!;
    const { x, y: base, z } = this.cars[ride];
    const speed = Math.hypot(vx, vz);
    if (speed < TRAMPLE.from) return;
    for (const victim of fighters) {
      const { id, body, combat, team } = victim;
      if (!body || id === driver.id || combat.health <= 0 || this.cars[body.ride]) continue;
      const { ahead, side } = aside({ x, y: base, z, heading }, body);
      if (Math.abs(ahead) > TRAMPLE.halfLength || Math.abs(side) > TRAMPLE.halfWidth || Math.abs(body.y - base) > TRAMPLE.height) continue;
      if (tick < (this.struck.get(id) ?? 0)) continue;
      this.struck.set(id, tick + TRAMPLE.again);
      body.sitting = -1;
      const [fx, fz] = [vx / speed, vz / speed];
      shove(body, { x: fx, y: 0.5, z: fz }, speed * TRAMPLE.push);
      if (team !== driver.team) referee.hurt(outcome, driver.id, victim, speed * speed * TRAMPLE.damage, RUN_OVER, false, tick);
    }
  }

  /** Dois carros batendo: cada um sai pro seu lado. */
  private crash(a: PlayerState, b: PlayerState): void {
    const [one, other] = [this.cars[a.ride], this.cars[b.ride]];
    const [dx, dz] = [other.x - one.x, other.z - one.z];
    const gap = Math.hypot(dx, dz) || 1;
    const deep = DRIVE.radius * 2.4 - gap;
    if (deep <= 0 || Math.abs(one.y - other.y) > 1.5) return;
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
      if (car.taken) return;
      const home = this.homes[i];
      const near = (at: Point, reach: number) => fighters.some(({ body }) => body && Math.hypot(body.x - at.x, body.z - at.z) < reach);
      const lost = car.y < this.map.voidY;
      if (Math.hypot(car.x - home.x, car.z - home.z) < AWAY && !lost && car.damage === 0) return;
      if (!lost && (tick - this.leftAt[i] < BACK_TICKS || near(car, LONELY))) return;
      if (near(home, 3)) return;
      this.cars[i] = { ...home };
      this.wear[i] = freshWear();
      moved = true;
    });
    if (moved) setCars(this.world, this.cars);
  }

  /** Só o que saiu da vaga viaja. */
  pack(): PackedCar[] {
    return this.cars.flatMap(({ x, y, z, yaw, driver, taken, damage }, i): PackedCar[] => {
      const home = this.homes[i];
      const there = !taken && !damage && x === home.x && z === home.z && yaw === home.yaw;
      return there ? [] : [[i, round(x), round(y), round(z), round(yaw), driver + 1, taken, damage]];
    });
  }
}

/** Do lado do convidado: os carros como o host contou. */
export function unpackCars(homes: readonly Car[], packed: readonly PackedCar[]): Car[] {
  const cars = homes.map((car) => ({ ...car }));
  for (const [i, x, y, z, yaw, driver, taken, damage] of packed) if (cars[i]) Object.assign(cars[i], { x, y, z, yaw, driver: driver - 1, taken, damage });
  return cars;
}
