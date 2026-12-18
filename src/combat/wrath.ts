import type { GameMap } from '../map/types';
import { sceneryBlocks } from '../map/world';
import { WRATH } from '../sim/config';
import { nightAt, SKY_BODIES, skyBodyAt } from '../sim/daylight';
import type { Ray } from '../sim/hitscan';
import { WEAPONS, weaponIndex, type WeaponKind } from '../sim/weapons';
import type { Fighter, Referee, Verdict } from './referee';

/** id que sobe a cada vez, figura do céu, quem atirou nela e se o raio já caiu (0 ou 1). */
export type WrathView = [id: number, body: number, target: number, struck: number];
export const WRATH_LENGTH = 4;

const SKY_WEAPON = weaponIndex('ceu');
/** Faca não alcança e granada cai antes. */
const REACHES: readonly WeaponKind[] = ['pistola', 'submetralhadora', 'fuzil', 'escopeta', 'sniper', 'lançador', 'arco'];

/** Quem atira no sol ou na lua leva o troco. Só o host usa. */
export class Wrath {
  private count = 0;
  private active: { body: number; target: number; strikeAt: number; endsAt: number; struck: boolean } | null = null;

  constructor(private readonly map: GameMap, private readonly referee: Referee, private readonly now: () => number = Date.now) {}

  /** Uma figura por vez: enquanto ela se vinga, outros tiros não contam. */
  provoke(shooter: number, weapon: number, rays: readonly Ray[], tick: number): void {
    if (this.active || !REACHES.includes(WEAPONS[weapon].kind)) return;
    const night = nightAt(this.now());
    const body = SKY_BODIES.findIndex((_, i) => rays.some((ray) => this.hits(ray, i, night)));
    if (body < 0) return;
    this.count++;
    this.active = { body, target: shooter, strikeAt: tick + WRATH.charge, endsAt: tick + WRATH.charge + WRATH.fade, struck: false };
  }

  private hits(ray: Ray, body: number, night: number): boolean {
    const at = skyBodyAt(body, night);
    const close = ray.dx * at.x + ray.dy * at.y + ray.dz * at.z > Math.cos(SKY_BODIES[body].size * WRATH.forgiving);
    return close && at.y > 0 && !sceneryBlocks(this.map, ray);
  }

  step(tick: number, fighters: readonly Fighter[]): Pick<Verdict, 'hits' | 'kills'> {
    const outcome: Pick<Verdict, 'hits' | 'kills'> = { hits: [], kills: [] };
    const { active } = this;
    if (!active) return outcome;
    if (!active.struck && tick >= active.strikeAt) {
      active.struck = true;
      const victim = fighters.find(({ id }) => id === active.target);
      // Nem a proteção de quem acabou de nascer segura.
      if (victim) this.referee.hurt(outcome, victim.id, { ...victim, shieldUntil: 0 }, WEAPONS[SKY_WEAPON].damage, SKY_WEAPON, false, tick);
    }
    if (tick >= active.endsAt) this.active = null;
    return outcome;
  }

  get view(): WrathView | null {
    return this.active && [this.count, this.active.body, this.active.target, Number(this.active.struck)];
  }
}
