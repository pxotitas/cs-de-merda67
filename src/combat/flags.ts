import type { Team } from '../map/types';
import { findFloor } from '../sim/collision';
import { FLAGS, PLAYER, TICK_RATE } from '../sim/config';
import type { World } from '../sim/types';
import type { Point } from './blast';
import { NOBODY, type Handler } from './bomb';

export const FLAG_STATE = { home: 0, carried: 1, loose: 2 } as const;
const TEAMS = ['blue', 'red'] as const;

/** Pra cada bandeira, azul e depois vermelha: estado, x, y, z, quem carrega, segundos pra voltar sozinha. */
export type FlagsView = number[];
const FLAG_FIELDS = 6;
export const FLAGS_LENGTH = FLAG_FIELDS * TEAMS.length;

export interface FlagNow extends Point {
  team: Team;
  state: number;
  carrier: number;
  seconds: number;
}

export const readFlags = (view: FlagsView): FlagNow[] =>
  TEAMS.map((team, i) => {
    const [state, x, y, z, carrier, seconds] = view.slice(i * FLAG_FIELDS);
    return { team, state, x, y, z, carrier, seconds };
  });

interface Flag {
  team: Team;
  home: Point;
  at: Point;
  state: number;
  carrier: number;
  backAt: number;
}

const round = (n: number) => Math.round(n * 100) / 100;
const touches = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z) < FLAGS.reach && Math.abs(a.y - b.y) < PLAYER.height;

/** Rouba-bandeira: pega a do outro time e traz pra junto da sua, que precisa estar em casa. Só o host usa. */
export class Flags {
  private readonly flags: Flag[];

  constructor(bases: Record<Team, Point>, private readonly world: World) {
    this.flags = TEAMS.map((team) => ({ team, home: bases[team], at: bases[team], state: FLAG_STATE.home, carrier: NOBODY, backAt: 0 }));
  }

  /** Devolve o time que marcou ponto neste tick. */
  step(tick: number, players: readonly Handler[]): Team | null {
    for (const flag of this.flags) {
      if (flag.state === FLAG_STATE.carried) this.follow(flag, tick, players);
      else this.wait(flag, tick, players);
    }
    for (const flag of this.flags) {
      const own = this.flags.find(({ team }) => team !== flag.team)!;
      if (flag.state !== FLAG_STATE.carried || own.state !== FLAG_STATE.home || !touches(flag.at, own.home)) continue;
      this.sendHome(flag);
      return own.team;
    }
    return null;
  }

  private follow(flag: Flag, tick: number, players: readonly Handler[]): void {
    const holder = players.find(({ id }) => id === flag.carrier);
    const { x, y, z } = holder?.body ?? flag.at;
    flag.at = { x, y, z };
    if (holder?.alive && holder.team !== flag.team) return;
    const floor = findFloor(this.world.solid, x, z, y + 0.2, -FLAGS.dropReach);
    // Caiu no vazio: ninguém alcança, então volta.
    if (floor === null) {
      this.sendHome(flag);
      return;
    }
    Object.assign(flag, { at: { x, y: floor, z }, state: FLAG_STATE.loose, carrier: NOBODY, backAt: tick + FLAGS.backTicks });
  }

  private wait(flag: Flag, tick: number, players: readonly Handler[]): void {
    const toucher = players.find(({ alive, body, team }) => alive && touches(flag.at, body) && (team !== flag.team || flag.state === FLAG_STATE.loose));
    if (toucher && toucher.team !== flag.team) Object.assign(flag, { state: FLAG_STATE.carried, carrier: toucher.id });
    else if (flag.state === FLAG_STATE.loose && (toucher || tick >= flag.backAt)) this.sendHome(flag);
  }

  private sendHome(flag: Flag): void {
    Object.assign(flag, { at: flag.home, state: FLAG_STATE.home, carrier: NOBODY });
  }

  view(tick: number): FlagsView {
    return this.flags.flatMap(({ state, at, carrier, backAt }) => [
      state, round(at.x), round(at.y), round(at.z), carrier, state === FLAG_STATE.loose ? Math.max(0, Math.ceil((backAt - tick) / TICK_RATE)) : 0,
    ]);
  }
}
