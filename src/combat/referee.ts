import type { Team } from '../map/types';
import { damageOf, type CombatState, type Shot } from '../sim/combat';
import { COMBAT, TICK_RATE } from '../sim/config';
import type { World } from '../sim/types';
import { shove } from './blast';
import type { PlayerState } from '../sim/types';
import { soften, type Armor } from '../sim/prices';
import { WEAPONS } from '../sim/weapons';
import type { HitEvent, HurtEvent, KillEvent, ShotEvent } from './events';
import type { History } from './history';
import { traceShot, type Target } from './trace';

export interface Fighter {
  id: number;
  team: Team;
  combat: CombatState;
  history: History;
  /** O corpo, pra empurrar. */
  body?: PlayerState;
  /** Colete e capacete, só no casual. */
  armor?: Armor;
  /** Tick até quando não leva dano. */
  shieldUntil: number;
}

export interface Verdict {
  shot: ShotEvent;
  hits: (HitEvent & HurtEvent)[];
  kills: KillEvent[];
}

/** Decide o que um tiro fez. Só o host usa. */
export class Referee {
  constructor(private readonly world: World) {}

  /** seen: o tick em que o atirador via os outros. */
  judge(shooter: Fighter, shot: Shot, seen: number, tick: number, fighters: readonly Fighter[]): Verdict {
    const oldest = tick - COMBAT.maxRewind * TICK_RATE;
    const moment = Math.max(oldest, Math.min(tick, seen));
    const enemies = fighters.filter((f) => f.team !== shooter.team && f.combat.health > 0);
    const targets = enemies.flatMap((f): Target[] => {
      const pose = f.history.at(moment);
      return pose ? [{ id: f.id, ...pose }] : [];
    });

    const { range, knock } = WEAPONS[shot.weapon];
    const damage = new Map<number, { amount: number; head: boolean }>();
    const ends = shot.rays.map((ray) => {
      const { end, distance, hit } = traceShot(this.world, ray, range, targets, { car: shooter.body?.ride });
      if (hit) {
        const total = damage.get(hit.id) ?? { amount: 0, head: false };
        total.amount += damageOf(shot, hit.part, distance);
        total.head ||= hit.part === 'head';
        damage.set(hit.id, total);
      }
      return end;
    });

    const verdict: Verdict = { shot: { shooter: shooter.id, weapon: shot.weapon, ends }, hits: [], kills: [] };
    for (const [id, { amount, head }] of damage) {
      const victim = enemies.find((f) => f.id === id)!;
      const [ray] = shot.rays;
      if (knock > 0 && victim.body) shove(victim.body, { x: ray.dx, y: 0.6, z: ray.dz }, knock * (shot.heavy ? 1.4 : 1));
      this.hurt(verdict, shooter.id, victim, amount, shot.weapon, head, tick);
    }
    return verdict;
  }

  /** Tira vida e anota quem fez. Recém-nascido não sente. */
  hurt(into: Pick<Verdict, 'hits' | 'kills'>, attacker: number, victim: Fighter, amount: number, weapon: number, head: boolean, tick: number, picture?: number): void {
    const { combat, id } = victim;
    if (tick < victim.shieldUntil || combat.health <= 0) return;
    const damage = Math.min(combat.health, Math.max(1, Math.round(victim.armor ? soften(victim.armor, amount, weapon, head) : amount)));
    combat.health -= damage;
    into.hits.push({ attacker, victim: id, damage, head });
    if (combat.health === 0) into.kills.push({ killer: attacker, victim: id, weapon, head, picture });
  }
}
