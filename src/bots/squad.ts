import type { Point } from '../combat/blast';
import { TICK_RATE } from '../sim/config';
import { WEAPONS } from '../sim/weapons';
import type { Brain } from '../session/hostSession';
import type { SessionHooks } from '../session/session';
import { Bot } from './bot';
import { BOTS } from './config';
import type { Navigator } from './navigator';
import type { BotLevel } from './skills';

export interface Noise {
  shooter: number;
  reach: number;
  tick: number;
}

export interface Report extends Point {
  target: number;
  by: number;
  tick: number;
}

const FORGET = 2 * TICK_RATE;
const SMOKE_TICKS = 11 * TICK_RATE;
/** Um aviso leva isto pra chegar nos outros. */
const WORD_DELAY = 0.6 * TICK_RATE;

/** O que os bots de uma partida sabem juntos: barulho, fumaça, quem viu quem e quem está indo pra cima. */
export class Squad {
  navigator: Navigator | null = null;
  clouds: (Point & { until: number })[] = [];
  flashes: (Point & { radius: number; tick: number })[] = [];
  noises: Noise[] = [];
  private reports: Report[] = [];
  private readonly pains = new Map<number, { attacker: number; tick: number }>();
  private readonly pushing = new Set<number>();
  private tick = 0;

  /** wake: chamado quando a partida anda pela primeira vez, pra malha só ser feita se alguém for jogar. */
  constructor(readonly level: () => BotLevel, private readonly wake: () => void) {}

  /** Escuta a partida sem atrapalhar quem desenha e toca som. */
  listen(hooks: SessionHooks): SessionHooks {
    return {
      ...hooks,
      onShot: (shot) => {
        const { sound, slot } = WEAPONS[shot.weapon];
        const reach = sound === 'silenced' || slot >= 2 ? BOTS.quietHearing : BOTS.shotHearing;
        this.noises.push({ shooter: shot.shooter, reach, tick: this.tick });
        hooks.onShot(shot);
      },
      onBlast: (blast) => {
        const { x, y, z, weapon } = blast;
        const spec = WEAPONS[weapon].projectile;
        if (spec?.effect === 'smoke') this.clouds.push({ x, y, z, until: this.tick + SMOKE_TICKS });
        if (spec?.effect === 'flash') this.flashes.push({ x, y, z, radius: spec.radius, tick: this.tick });
        hooks.onBlast(blast);
      },
      onHit: (hit) => {
        this.pains.set(hit.victim, { attacker: 0, tick: this.tick });
        hooks.onHit(hit);
      },
    };
  }

  advance(tick: number): void {
    if (tick === this.tick) return;
    if (this.tick === 0) this.wake();
    this.tick = tick;
    this.noises = this.noises.filter((noise) => tick - noise.tick < FORGET);
    this.flashes = this.flashes.filter((flash) => tick - flash.tick < FORGET);
    this.clouds = this.clouds.filter(({ until }) => tick < until);
    this.reports = this.reports.filter((report) => tick - report.tick < FORGET);
  }

  report(target: number, at: Point, by: number): void {
    this.reports = [...this.reports.filter((old) => old.by !== by || this.tick - old.tick >= WORD_DELAY), { target, by, x: at.x, y: at.y, z: at.z, tick: this.tick }];
  }

  /** O aviso mais novo de um colega que já deu tempo de ouvir. */
  word(listener: number): Report | undefined {
    return [...this.reports].reverse().find((report) => report.by !== listener && this.tick - report.tick >= WORD_DELAY);
  }

  painOf(id: number, since: number): { attacker: number; tick: number } | null {
    const pain = this.pains.get(id);
    return pain && pain.tick > since ? pain : null;
  }

  mayPush(id: number, limit: number): boolean {
    if (this.pushing.has(id)) return true;
    if (this.pushing.size >= limit) return false;
    this.pushing.add(id);
    return true;
  }

  stepBack(id: number): void {
    this.pushing.delete(id);
  }

  brain(index: number): Brain {
    const bot = new Bot(this, index);
    return (tick, around) => {
      this.advance(tick);
      return bot.think(tick, around);
    };
  }
}
