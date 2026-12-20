import type { Team } from '../map/types';
import type { Site } from '../map/sites';
import { findFloor } from '../sim/collision';
import { BOMB, PLAYER, TICK_RATE } from '../sim/config';
import type { PlayerState, World } from '../sim/types';
import type { Point } from './blast';

/** carried: com alguém. loose: no chão. armed: plantada, contando. */
export const BOMB_STATE = { carried: 0, loose: 1, armed: 2, defused: 3, gone: 4 } as const;

/** estado, x, y, z, quem carrega, time que ataca (0 azul, 1 vermelho), segundos até estourar, quem está mexendo, quanto já fez (0 a 100). */
export type BombView = [state: number, x: number, y: number, z: number, carrier: number, attackers: number, seconds: number, worker: number, progress: number];
export const BOMB_LENGTH = 9;
export const NOBODY = -1;

export interface Handler {
  id: number;
  team: Team;
  alive: boolean;
  using: boolean;
  /** Tem o alicate, que desarma mais rápido. */
  pliers?: boolean;
  body: PlayerState;
}

const round = (n: number) => Math.round(n * 100) / 100;
const flatGap = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
const near = (a: Point, b: Point, reach: number) => flatGap(a, b) < reach && Math.abs(a.y - b.y) < PLAYER.height / 2;

/** A bombona do modo casual: um time planta num dos dois lugares, o outro desarma. Só o host usa. */
export class Bomb {
  winner: Team | null = null;
  private state: number = BOMB_STATE.loose;
  private at: Point = { x: 0, y: 0, z: 0 };
  private carrier = NOBODY;
  private planter = NOBODY;
  private given = false;
  private defuser = NOBODY;
  private shy = { id: NOBODY, until: 0 };
  private blowsAt = 0;
  private worker = NOBODY;
  private work = 0;
  private needed = BOMB.plantTicks;

  constructor(readonly attackers: Team, private readonly sites: readonly Site[], private readonly world: World, private readonly home: Point) {}

  get armed(): boolean {
    return this.state === BOMB_STATE.armed;
  }

  get planted(): number {
    return this.planter;
  }

  get defusedBy(): number {
    return this.defuser;
  }

  /** Larga de propósito, na frente. Devolve false se não era essa pessoa que carregava. */
  release(id: number, ahead: Point, tick: number): boolean {
    if (this.state !== BOMB_STATE.carried || this.carrier !== id) return false;
    this.drop(ahead);
    this.shy = { id, until: tick + BOMB.shyTicks };
    return true;
  }

  /** Devolve o ponto da explosão no tick em que ela acontece. */
  step(tick: number, players: readonly Handler[]): Point | null {
    if (this.state === BOMB_STATE.carried) this.carry(tick, players);
    else if (this.state === BOMB_STATE.loose) this.wait(tick, players);
    else if (this.state === BOMB_STATE.armed) return this.count(tick, players);
    return null;
  }

  private carry(tick: number, players: readonly Handler[]): void {
    const holder = players.find(({ id }) => id === this.carrier);
    if (!holder || !holder.alive || holder.team !== this.attackers) {
      this.drop(holder?.body ?? this.at);
      return;
    }
    const { x, y, z } = holder.body;
    this.at = { x, y, z };
    const inside = this.sites.some((site) => near(site, holder.body, BOMB.siteRadius));
    if (!this.busy(holder, inside, BOMB.plantTicks)) return;
    this.state = BOMB_STATE.armed;
    this.planter = holder.id;
    this.carrier = NOBODY;
    this.blowsAt = tick + BOMB.fuseTicks;
  }

  /** Cai no chão debaixo de quem morreu. No vazio, volta pra base do time que ataca. */
  private drop(from: Point): void {
    const floor = findFloor(this.world.solid, from.x, from.z, from.y + 0.2, -BOMB.dropReach);
    this.at = floor === null ? { ...this.home } : { x: from.x, y: floor, z: from.z };
    this.state = BOMB_STATE.loose;
    this.carrier = this.worker = NOBODY;
    this.work = 0;
  }

  private wait(tick: number, players: readonly Handler[]): void {
    const able = players.filter(({ alive, team }) => alive && team === this.attackers);
    const taker = this.given ? able.find(({ id, body }) => near(this.at, body, BOMB.pickReach) && (id !== this.shy.id || tick >= this.shy.until)) : able[Math.floor(Math.random() * able.length)];
    if (!taker) return;
    this.given = true;
    this.carrier = taker.id;
    this.state = BOMB_STATE.carried;
  }

  private count(tick: number, players: readonly Handler[]): Point | null {
    if (tick >= this.blowsAt) {
      this.state = BOMB_STATE.gone;
      this.winner = this.attackers;
      return this.at;
    }
    const able = players.filter(({ alive, team, using, body }) => alive && using && team !== this.attackers && near(this.at, body, BOMB.defuseReach));
    const worker = able.find(({ id }) => id === this.worker) ?? able[0];
    this.needed = worker?.pliers ? BOMB.quickDefuseTicks : BOMB.defuseTicks;
    if (!this.busy(worker, worker !== undefined, this.needed)) return null;
    this.defuser = worker!.id;
    this.state = BOMB_STATE.defused;
    this.winner = this.attackers === 'red' ? 'blue' : 'red';
    return null;
  }

  /** Conta o trabalho de quem está parado segurando a tecla. Devolve true quando termina. */
  private busy(who: Handler | undefined, allowed: boolean, needed: number): boolean {
    const working = who && allowed && who.using && who.body.grounded && Math.hypot(who.body.vx, who.body.vz) < BOMB.stillSpeed;
    if (!working || who.id !== this.worker) this.work = 0;
    this.worker = working ? who.id : NOBODY;
    if (!working) return false;
    this.work++;
    if (this.work < needed) return false;
    this.worker = NOBODY;
    this.work = 0;
    return true;
  }

  /** Quem defende não sabe onde ela está até plantarem: nem pela rede dá pra espiar. */
  viewFor(team: Team, tick: number): BombView {
    const hidden = team !== this.attackers && (this.state === BOMB_STATE.carried || this.state === BOMB_STATE.loose);
    const { x, y, z } = hidden ? { x: 0, y: 0, z: 0 } : this.at;
    return [
      hidden ? BOMB_STATE.carried : this.state,
      round(x),
      round(y),
      round(z),
      hidden ? NOBODY : this.carrier,
      this.attackers === 'blue' ? 0 : 1,
      this.armed ? Math.max(0, Math.ceil((this.blowsAt - tick) / TICK_RATE)) : 0,
      hidden ? NOBODY : this.worker,
      hidden ? 0 : Math.round((this.work / this.needed) * 100),
    ];
  }
}
