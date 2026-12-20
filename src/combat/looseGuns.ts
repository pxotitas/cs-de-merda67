import { findFloor } from '../sim/collision';
import { PLAYER, TICK_RATE } from '../sim/config';
import type { World } from '../sim/types';
import type { Point } from './blast';

const REACH = 1.2;
/** Quem largou só pega de volta depois disto, senão grudava na mão de novo. */
const SHY = 1.2 * TICK_RATE;
const DEEPEST = -30;
const MOST = 40;

export interface LooseGun extends Point {
  id: number;
  weapon: number;
  ammo: number;
  reserve: number;
  owner: number;
  freeAt: number;
}

/** Armas largadas no chão do casual. Ficam até o round acabar. */
export class LooseGuns {
  private list: LooseGun[] = [];
  private nextId = 1;

  constructor(private readonly world: World) {}

  clear(): void {
    this.list = [];
  }

  drop(gun: Pick<LooseGun, 'weapon' | 'ammo' | 'reserve' | 'owner'>, { x, y, z }: Point, tick: number): void {
    const floor = findFloor(this.world.solid, x, z, y + 0.3, DEEPEST);
    if (floor === null) return;
    this.list.push({ ...gun, id: this.nextId++, x, y: floor, z, freeAt: tick + SHY });
    if (this.list.length > MOST) this.list.shift();
  }

  /** A arma mais perto que esta pessoa pode pegar. */
  near(id: number, body: Point, tick: number): LooseGun | undefined {
    const gap = (gun: Point) => Math.hypot(gun.x - body.x, gun.z - body.z);
    return this.list
      .filter((gun) => gap(gun) < REACH && Math.abs(gun.y - body.y) < PLAYER.height && (gun.owner !== id || tick >= gun.freeAt))
      .sort((a, b) => gap(a) - gap(b))[0];
  }

  take(gun: LooseGun): void {
    this.list = this.list.filter((other) => other !== gun);
  }

  pack(): [number, number, number, number, number][] {
    const round = (n: number) => Math.round(n * 100) / 100;
    return this.list.map(({ id, weapon, x, y, z }) => [id, weapon, round(x), round(y), round(z)]);
  }
}
