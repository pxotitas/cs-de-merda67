import type { Team } from '../map/types';
import { BOUNTY, type Armor } from '../sim/prices';
import { WEAPONS } from '../sim/weapons';
import type { Reason } from './match';

/** Dinheiro do casual. */
export const MONEY = {
  start: 800,
  most: 16000,
  win: { eliminação: 3250, tempo: 3250, estouro: 3500, desarme: 3500 } satisfies Record<Reason, number>,
  /** Perder paga mais a cada derrota seguida, pra ninguém ficar sem nada. */
  loss: [1400, 1900, 2400, 2900, 3400],
  plant: 300,
  defuse: 300,
  /** Perderam o round, mas a bombona foi plantada. */
  plantedAnyway: 800,
} as const;

export interface Purse {
  money: number;
  armor: Armor;
  pliers: boolean;
  /** O que comprou neste round e quanto pagou. Dá pra devolver. */
  bought: Map<number, number>;
}

const naked = (): Armor => ({ vest: 0, helmet: false });
const fresh = (): Purse => ({ money: MONEY.start, armor: naked(), pliers: false, bought: new Map() });

export interface Outcome {
  winner: Team | null;
  reason: Reason;
  attackers: Team;
  planted: boolean;
}

/** Quem tem quanto. Só o host mexe. */
export class Economy {
  private readonly purses = new Map<number, Purse>();
  private readonly streaks: Record<Team, number> = { blue: 0, red: 0 };

  of(id: number): Purse {
    const purse = this.purses.get(id) ?? fresh();
    this.purses.set(id, purse);
    return purse;
  }

  pay(id: number, amount: number): void {
    const purse = this.of(id);
    purse.money = Math.max(0, Math.min(MONEY.most, purse.money + amount));
  }

  killed(killer: number, weapon: number): void {
    this.pay(killer, BOUNTY[WEAPONS[weapon].kind]);
  }

  /** Morreu: perde o que vestia. */
  strip(id: number): void {
    const purse = this.of(id);
    purse.armor = naked();
    purse.pliers = false;
    purse.bought.clear();
  }

  /** Quanto este time ganha se perder agora. */
  lossOf(team: Team): number {
    return MONEY.loss[Math.min(this.streaks[team], MONEY.loss.length - 1)];
  }

  finish({ winner, reason, attackers, planted }: Outcome, players: readonly { id: number; team: Team; alive: boolean }[]): void {
    for (const { id, team, alive } of players) {
      if (team === winner) this.pay(id, MONEY.win[reason]);
      // Quem ataca e se esconde até o tempo acabar não ganha nada.
      else if (!(reason === 'tempo' && team === attackers && alive)) this.pay(id, this.lossOf(team) + (planted && team === attackers ? MONEY.plantedAnyway : 0));
    }
    for (const team of ['blue', 'red'] as const) this.streaks[team] = team === winner ? Math.max(0, this.streaks[team] - 1) : Math.min(MONEY.loss.length - 1, this.streaks[team] + 1);
  }

  /** Trocou de lado ou de partida: todo mundo volta pro começo. */
  reset(): void {
    this.purses.clear();
    this.streaks.blue = this.streaks.red = 0;
  }

  forget(id: number): void {
    this.purses.delete(id);
  }

  closeTill(): void {
    for (const { bought } of this.purses.values()) bought.clear();
  }
}
