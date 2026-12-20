import type { Point } from '../combat/blast';
import { Bomb, NOBODY, type BombView, type Handler } from '../combat/bomb';
import { Flags, type FlagsView } from '../combat/flags';
import { ATTACK_SIDE, basesOf, sitesOf } from '../map/sites';
import type { GameMap, Team } from '../map/types';
import { BOMB, FLAGS } from '../sim/config';
import type { World } from '../sim/types';
import type { Loadout } from '../sim/weapons';
import { Ladder } from './ladder';
import type { Call, Match, MatchMode } from './match';

const TEAMS: readonly Team[] = ['blue', 'red'];
const other = (team: Team): Team => (team === 'blue' ? 'red' : 'blue');

/** O que se faz no round além de matar: plantar e desarmar, levar bandeira ou subir a escadinha. Recomeça a cada round. */
export class Objective {
  private bomb: Bomb | null = null;
  private ladder: Ladder | null = null;
  private flags: Flags | null = null;
  private captures: Record<Team, number> = { blue: 0, red: 0 };
  /** Quem já fechou o round antes do tempo. */
  private champion: Team | null = null;

  constructor(private readonly mode: MatchMode, private readonly map: GameMap, private readonly world: World, attackers: Team) {
    this.restart(attackers);
  }

  restart(attackers: Team): void {
    this.champion = null;
    this.captures = { blue: 0, red: 0 };
    if (this.mode === 'rouba-bandeira') this.flags = new Flags(basesOf(this.map), this.world);
    if (this.mode === 'escadinha') this.ladder = new Ladder();
    if (this.mode === 'casual') this.bomb = new Bomb(attackers, sitesOf(this.map), this.world, this.map.spawns.find(({ team }) => team === ATTACK_SIDE)!);
  }

  /** As armas que o modo obriga, ou null se cada um usa as suas. */
  loadoutOf(id: number): Loadout | null {
    return this.ladder?.loadoutOf(id) ?? null;
  }

  /** Devolve true se quem matou subiu de degrau e precisa trocar de arma. */
  killed(killer: { id: number; team: Team }, weapon: number, match: Match): boolean {
    if (!this.ladder) {
      if (!this.flags) match.count(killer.team);
      return false;
    }
    if (!match.playing || !this.ladder.climb(killer.id, weapon)) return false;
    match.reach(killer.team, this.ladder.stepOf(killer.id));
    if (this.ladder.finished(killer.id)) this.champion = killer.team;
    return true;
  }

  /** Devolve onde a bombona estourou, no tick em que estoura. */
  step(tick: number, players: readonly Handler[], match: Match): Point | null {
    const scorer = this.flags?.step(tick, players);
    if (scorer) {
      match.reach(scorer, ++this.captures[scorer]);
      if (this.captures[scorer] >= FLAGS.goal) this.champion = scorer;
    }
    return this.bomb?.step(tick, players) ?? null;
  }

  call(players: readonly Handler[]): Call | undefined {
    if (this.champion) return { winner: this.champion, onTime: null, reason: 'eliminação' };
    if (!this.bomb) return undefined;
    const { attackers, armed, winner } = this.bomb;
    const defenders = other(attackers);
    const gone = (team: Team) => !players.some((one) => one.team === team && one.alive);
    const both = TEAMS.every((team) => players.some((one) => one.team === team));
    const wiped = !both ? null : gone(defenders) ? attackers : gone(attackers) && !armed ? defenders : null;
    return { winner: winner ?? wiped, onTime: armed ? null : defenders, reason: winner === attackers ? 'estouro' : winner ? 'desarme' : 'eliminação' };
  }

  /** Quem plantou e quem desarmou, pro pagamento. */
  get hands(): { planter: number; defuser: number } {
    return { planter: this.bomb?.planted ?? NOBODY, defuser: this.bomb?.defusedBy ?? NOBODY };
  }

  releaseBomb(id: number, ahead: Point, tick: number): boolean {
    return this.bomb?.release(id, ahead, tick) ?? false;
  }

  flagsView(tick: number): FlagsView | null {
    return this.flags?.view(tick) ?? null;
  }

  viewFor(team: Team, tick: number): BombView | null {
    return this.bomb?.viewFor(team, tick) ?? null;
  }
}

/** Dano da bombona a esta distância. Atravessa parede, pra ninguém se esconder atrás da caixa do lado. */
export function bombDamage(distance: number): number {
  if (distance >= BOMB.radius) return 0;
  return BOMB.damage * Math.min(1, (BOMB.radius - distance) / (BOMB.radius - BOMB.killRadius));
}
