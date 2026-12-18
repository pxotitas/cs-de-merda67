import type { Team } from '../map/types';
import { damageOf, type CombatState, type Shot } from '../sim/combat';
import { COMBAT, TICK_RATE } from '../sim/config';
import type { World } from '../sim/types';
import { WEAPONS } from '../sim/weapons';
import type { HitEvent, HurtEvent, KillEvent, ShotEvent } from './events';
import type { History } from './history';
import { traceShot, type Target } from './trace';

export interface Fighter {
  id: number;
  team: Team;
  combat: CombatState;
  history: History;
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

    const { range } = WEAPONS[shot.weapon];
    const damage = new Map<number, { amount: number; head: boolean }>();
    const ends = shot.rays.map((ray) => {
      const { end, distance, hit } = traceShot(this.world, ray, range, targets);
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
      if (tick < victim.shieldUntil) continue;
      const dealt = Math.min(victim.combat.health, Math.max(1, Math.round(amount)));
      victim.combat.health -= dealt;
      verdict.hits.push({ attacker: shooter.id, victim: id, damage: dealt, head });
      if (victim.combat.health === 0) verdict.kills.push({ killer: shooter.id, victim: id, weapon: shot.weapon, head });
    }
    return verdict;
  }
}
