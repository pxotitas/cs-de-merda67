import type { Team } from '../map/types';
import { SHOP, TICK_RATE } from '../sim/config';

/** A posição na lista é o número que viaja pela rede. */
export const MODES = ['mata-mata', 'eliminação', 'casual', 'rouba-bandeira', 'escadinha', 'kart'] as const;
export type MatchMode = (typeof MODES)[number];
const RESPAWNS: Record<MatchMode, boolean> = { 'mata-mata': true, eliminação: false, casual: false, 'rouba-bandeira': true, escadinha: true, kart: true };
export const respawnsIn = (mode: number) => RESPAWNS[MODES[mode] ?? 'mata-mata'];

export interface MatchRules {
  mode: MatchMode;
  rounds: number;
  minutes: number;
  /** Troca de mapa quando a partida acaba. */
  changeMap: boolean;
  /** Ids dos mapas que entram na troca. Vazio: todos. */
  maps: readonly string[];
}

/** No kart, rounds é a quantidade de voltas, e o tempo não conta. */
export const DEFAULT_RULES: MatchRules = { mode: 'mata-mata', rounds: 3, minutes: 5, changeMap: true, maps: [] };
const MAX_MAPS = 40;
const LIMITS = { rounds: [1, 24], minutes: [1, 20] } as const;

export function cleanRules(data: unknown): MatchRules {
  const saved = (typeof data === 'object' && data !== null ? data : {}) as Partial<MatchRules>;
  const limit = (key: 'rounds' | 'minutes') => {
    const value = Math.round(Number(saved[key]));
    return Number.isFinite(value) && value > 0 ? Math.min(LIMITS[key][1], Math.max(LIMITS[key][0], value)) : DEFAULT_RULES[key];
  };
  return {
    mode: MODES.find((mode) => mode === saved.mode) ?? DEFAULT_RULES.mode,
    rounds: limit('rounds'),
    minutes: limit('minutes'),
    changeMap: saved.changeMap !== false,
    maps: Array.isArray(saved.maps) ? saved.maps.filter((id) => typeof id === 'string').slice(0, MAX_MAPS) : [],
  };
}

/** fase, modo, round atual, total, segundos, rounds do azul e do vermelho, pontos do round dos dois, quem venceu e como. */
export type MatchView = [phase: number, mode: number, round: number, rounds: number, seconds: number, blueWins: number, redWins: number, bluePoints: number, redPoints: number, winner: number, reason: number];
export const MATCH_LENGTH = 11;
/** freeze: só no casual, parado na base comprando. */
export const PHASE = { playing: 0, pause: 1, over: 2, freeze: 3 } as const;
/** Como o round acabou. A posição, mais um, é o número que viaja. */
export const REASONS = ['eliminação', 'tempo', 'estouro', 'desarme'] as const;
export type Reason = (typeof REASONS)[number];
export const WINNERS = ['empate', 'azul', 'vermelho'] as const;

const PAUSE = 6 * TICK_RATE;
const OVER = 9 * TICK_RATE;

/** O que a partida precisa saber de cada jogador que está no mapa. */
export interface Entrant {
  team: Team;
  alive: boolean;
}

/** O que o objetivo do modo acha do round. onTime: quem leva se o tempo acabar; null deixa o tempo correr sem acabar o round. */
export interface Call {
  winner: Team | null;
  onTime: Team | null;
  reason: Reason;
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
  private reason: Reason | null = null;
  private roundWinner: Team | null = null;
  private endsAt: number;

  constructor(readonly rules: MatchRules, tick = 0) {
    this.endsAt = 0;
    this.start(tick);
  }

  private get length(): number {
    return this.rules.minutes * 60 * TICK_RATE;
  }

  /** Se não, quem morre espera o próximo round. */
  get respawns(): boolean {
    return RESPAWNS[this.rules.mode];
  }

  count(team: Team): void {
    if (this.phase === PHASE.playing) this.points[team]++;
  }

  get playing(): boolean {
    return this.phase === PHASE.playing;
  }

  get frozen(): boolean {
    return this.phase === PHASE.freeze;
  }

  private get half(): number {
    return Math.ceil(this.rules.rounds / 2);
  }

  /** No casual os times trocam de lado na metade da partida. */
  get attackers(): Team {
    return this.round <= this.half ? 'red' : 'blue';
  }

  /** O primeiro round depois da troca. */
  get swapped(): boolean {
    return this.round === this.half + 1;
  }

  /** Quem levou o último round e como, ou null com ele andando. */
  get result(): { winner: Team | null; reason: Reason } | null {
    return this.reason && { winner: this.roundWinner, reason: this.reason };
  }

  /** Na escadinha os pontos são o degrau mais alto do time, e no rouba-bandeira, as bandeiras. */
  reach(team: Team, step: number): void {
    if (this.playing) this.points[team] = Math.max(this.points[team], step);
  }

  /** Devolve true no tick em que a espera acaba e o round começa. */
  thaw(tick: number): boolean {
    if (!this.frozen || tick < this.endsAt) return false;
    this.phase = PHASE.playing;
    this.endsAt = tick + this.length;
    return true;
  }

  step(tick: number, entrants: readonly Entrant[], call?: Call): MatchEvent {
    if (this.phase === PHASE.playing) {
      const winner = call && (call.winner ?? (tick >= this.endsAt ? call.onTime : null));
      if (winner) this.finishRound(winner === 'blue' ? -1 : 1, tick, call.winner ? call.reason : 'tempo');
      if (call) return null;
      const alive = (team: Team) => entrants.filter((one) => one.team === team && one.alive).length;
      const both = (['blue', 'red'] as const).every((team) => entrants.some((one) => one.team === team));
      const wiped = !this.respawns && both && (alive('blue') === 0 || alive('red') === 0);
      if (!wiped && tick < this.endsAt) return null;
      const score = this.respawns ? this.points : { blue: alive('blue'), red: alive('red') };
      this.finishRound(Math.sign(score.red - score.blue), tick, wiped ? 'eliminação' : 'tempo');
      return null;
    }
    if (this.frozen || tick < this.endsAt) return null;
    if (this.phase === PHASE.over) return 'finish';
    this.round++;
    this.start(tick);
    return 'restart';
  }

  private finishRound(lead: number, tick: number, reason: Reason): void {
    this.reason = reason;
    this.roundWinner = lead < 0 ? 'blue' : lead > 0 ? 'red' : null;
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
    const waits = this.rules.mode === 'casual';
    this.phase = waits ? PHASE.freeze : PHASE.playing;
    this.reason = null;
    this.points = { blue: 0, red: 0 };
    this.endsAt = tick + (waits ? SHOP.freezeTicks : this.length);
  }

  view(tick: number): MatchView {
    const seconds = Math.max(0, Math.ceil((this.endsAt - tick) / TICK_RATE));
    const { blue, red } = this.wins;
    return [this.phase, MODES.indexOf(this.rules.mode), this.round, this.rules.rounds, seconds, blue, red, this.points.blue, this.points.red, this.winner, this.reason ? REASONS.indexOf(this.reason) + 1 : 0];
  }
}
