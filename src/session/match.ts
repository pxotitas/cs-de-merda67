import type { Team } from '../map/types';
import { TICK_RATE } from '../sim/config';

/** A posição na lista é o número que viaja pela rede. */
export const MODES = ['mata-mata', 'eliminação'] as const;
export type MatchMode = (typeof MODES)[number];
const RESPAWNS: Record<MatchMode, boolean> = { 'mata-mata': true, eliminação: false };
export const respawnsIn = (mode: number) => RESPAWNS[MODES[mode] ?? 'mata-mata'];

export interface MatchRules {
  mode: MatchMode;
  rounds: number;
  minutes: number;
  /** Troca de mapa quando a partida acaba. */
  changeMap: boolean;
}

export const DEFAULT_RULES: MatchRules = { mode: 'mata-mata', rounds: 3, minutes: 5, changeMap: true };
const LIMITS = { rounds: [1, 15], minutes: [1, 20] } as const;

export function cleanRules(data: unknown): MatchRules {
  const saved = (typeof data === 'object' && data !== null ? data : {}) as Partial<MatchRules>;
  const limit = (key: 'rounds' | 'minutes') => {
    const value = Math.round(Number(saved[key]));
    return Number.isFinite(value) && value > 0 ? Math.min(LIMITS[key][1], Math.max(LIMITS[key][0], value)) : DEFAULT_RULES[key];
  };
  return {
    mode: saved.mode === 'eliminação' ? 'eliminação' : 'mata-mata',
    rounds: limit('rounds'),
    minutes: limit('minutes'),
    changeMap: saved.changeMap !== false,
  };
}

/** fase, modo, round atual, total, segundos, rounds do azul e do vermelho, pontos do round dos dois, quem venceu. */
export type MatchView = [phase: number, mode: number, round: number, rounds: number, seconds: number, blueWins: number, redWins: number, bluePoints: number, redPoints: number, winner: number];
export const MATCH_LENGTH = 10;
export const PHASE = { playing: 0, pause: 1, over: 2 } as const;
export const WINNERS = ['empate', 'azul', 'vermelho'] as const;

const PAUSE = 6 * TICK_RATE;
const OVER = 9 * TICK_RATE;

/** O que a partida precisa saber de cada jogador que está no mapa. */
export interface Entrant {
  team: Team;
  alive: boolean;
}

/** restart: todo mundo renasce. finish: acabou a partida, hora de trocar de mapa ou zerar. */
export type MatchEvent = 'restart' | 'finish' | null;

/** Conta rounds e tempo. Só o host usa; os convidados recebem a visão pronta. */
export class Match {
  private phase: number = PHASE.playing;
  private round = 1;
  private readonly wins: Record<Team, number> = { blue: 0, red: 0 };
  private points: Record<Team, number> = { blue: 0, red: 0 };
  private winner = 0;
  private endsAt: number;

  constructor(readonly rules: MatchRules, tick = 0) {
    this.endsAt = tick + this.length;
  }

  private get length(): number {
    return this.rules.minutes * 60 * TICK_RATE;
  }

  /** No modo eliminação quem morre espera o próximo round. */
  get respawns(): boolean {
    return this.rules.mode === 'mata-mata';
  }

  count(team: Team): void {
    if (this.phase === PHASE.playing) this.points[team]++;
  }

  step(tick: number, entrants: readonly Entrant[]): MatchEvent {
    if (this.phase === PHASE.playing) {
      const alive = (team: Team) => entrants.filter((one) => one.team === team && one.alive).length;
      const both = (['blue', 'red'] as const).every((team) => entrants.some((one) => one.team === team));
      const wiped = !this.respawns && both && (alive('blue') === 0 || alive('red') === 0);
      if (!wiped && tick < this.endsAt) return null;
      const score = this.respawns ? this.points : { blue: alive('blue'), red: alive('red') };
      this.finishRound(Math.sign(score.red - score.blue), tick);
      return null;
    }
    if (tick < this.endsAt) return null;
    if (this.phase === PHASE.over) return 'finish';
    this.round++;
    this.start(tick);
    return 'restart';
  }

  private finishRound(lead: number, tick: number): void {
    this.winner = lead < 0 ? 1 : lead > 0 ? 2 : 0;
    if (this.winner === 1) this.wins.blue++;
    if (this.winner === 2) this.wins.red++;
    const left = this.rules.rounds - this.round;
    const decided = Math.abs(this.wins.blue - this.wins.red) > left;
    this.phase = left === 0 || decided ? PHASE.over : PHASE.pause;
    if (this.phase === PHASE.over) this.winner = this.wins.blue > this.wins.red ? 1 : this.wins.red > this.wins.blue ? 2 : 0;
    this.endsAt = tick + (this.phase === PHASE.over ? OVER : PAUSE);
  }

  private start(tick: number): void {
    this.phase = PHASE.playing;
    this.points = { blue: 0, red: 0 };
    this.endsAt = tick + this.length;
  }

  view(tick: number): MatchView {
    const seconds = Math.max(0, Math.ceil((this.endsAt - tick) / TICK_RATE));
    const { blue, red } = this.wins;
    return [this.phase, this.respawns ? 0 : 1, this.round, this.rules.rounds, seconds, blue, red, this.points.blue, this.points.red, this.winner];
  }
}
