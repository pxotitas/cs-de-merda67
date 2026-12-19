import type { GameMap } from '../map/types';
import { isFree } from '../sim/collision';
import { COMBAT, TICK, TICK_RATE } from '../sim/config';
import { traceWorld, tracePlayer, type Ray } from '../sim/hitscan';
import type { PlayerState, World } from '../sim/types';
import { weaponIndex } from '../sim/weapons';
import type { Point } from './blast';
import type { Fighter, Referee, Verdict } from './referee';

export const JANITOR_WEAPON = weaponIndex('zelador');
export const JANITOR_STATE = { roaming: 0, hunting: 1, gone: 2 } as const;
/** x, y, z, rumo e o que está fazendo. */
export type JanitorView = [x: number, y: number, z: number, yaw: number, state: number];
export const JANITOR_LENGTH = 5;

const BODY = { height: 2.3, eye: 2, reach: 1.15 };
/** Correndo você escapa. Andando, não. */
const SPEED = { roaming: 1.7, hunting: 4.15 };
const HEALTH = 420;
const SIGHT = 17;
const HEARING = 24;
/** Continua atrás por este tempo depois de perder de vista. */
const STUBBORN = 5 * TICK_RATE;
const GONE = 22 * TICK_RATE;
/** Dá um respiro depois de pegar alguém. */
const FULL = 4 * TICK_RATE;
const THINK = 12;
/** Desta distância ele larga o caminho e pula em cima. */
const LUNGE = 2.5;
const CELL = 1;
const FAR_FROM_PEOPLE = 18;
const round = (n: number) => Math.round(n * 100) / 100;

/** Quadradinhos livres do mapa, pra achar caminho em volta das paredes. */
class Floor {
  private readonly free: boolean[];
  /** Vizinhos a que dá pra ir sem raspar em nada no meio do caminho. */
  private readonly links: readonly number[][];
  readonly columns: number;
  readonly rows: number;

  constructor(world: World, private readonly half: readonly [number, number]) {
    this.columns = Math.floor((half[0] * 2) / CELL);
    this.rows = Math.floor((half[1] * 2) / CELL);
    const fits = (x: number, z: number) => isFree(world.solid, x, 0.02, z, BODY.height);
    this.free = Array.from({ length: this.columns * this.rows }, (_, i) => {
      const { x, z } = this.middle(i);
      return fits(x, z);
    });
    this.links = this.free.map((free, i) => {
      const here = this.middle(i);
      return !free ? [] : this.around(i).filter((next) => {
        const there = this.middle(next);
        return fits((here.x + there.x) / 2, (here.z + there.z) / 2);
      });
    });
  }

  middle(i: number): { x: number; z: number } {
    return { x: -this.half[0] + ((i % this.columns) + 0.5) * CELL, z: -this.half[1] + (Math.floor(i / this.columns) + 0.5) * CELL };
  }

  cellAt({ x, z }: { x: number; z: number }): number {
    const inside = (value: number, most: number) => Math.max(0, Math.min(most - 1, Math.floor(value)));
    return inside((z + this.half[1]) / CELL, this.rows) * this.columns + inside((x + this.half[0]) / CELL, this.columns);
  }

  private around(i: number): number[] {
    const column = i % this.columns;
    return [column > 0 ? i - 1 : -1, column < this.columns - 1 ? i + 1 : -1, i - this.columns, i + this.columns].filter((next) => this.free[next]);
  }

  /** O quadradinho seguinte no caminho mais curto, ou null se não tem como. */
  stepToward(from: number, to: number): number | null {
    if (from === to) return to;
    const next = new Int32Array(this.free.length).fill(-1);
    next[to] = to;
    const queue = [to];
    for (let head = 0; head < queue.length; head++) {
      for (const cell of this.links[queue[head]]) {
        if (next[cell] >= 0) continue;
        next[cell] = queue[head];
        if (cell === from) return queue[head];
        queue.push(cell);
      }
    }
    return null;
  }

  pick(random: () => number): number {
    for (;;) {
      const i = Math.floor(random() * this.free.length);
      if (this.free[i]) return i;
    }
  }
}

/** Anda pelos corredores e vai atrás de quem vê ou ouve. Bala só espanta. Não é de time nenhum. Só o host usa. */
export class Janitor {
  private readonly floor: Floor;
  private x = 0;
  private z = 0;
  private yaw = 0;
  private health = HEALTH;
  private backAt = 0;
  private calmUntil = 0;
  private goal: number;
  private huntUntil = 0;
  private lunging = false;
  private waypoint: { x: number; z: number } | null = null;

  constructor({ halfSize }: GameMap, private readonly world: World, private readonly random: () => number = Math.random) {
    this.floor = new Floor(world, halfSize);
    this.goal = this.floor.pick(random);
    this.appear([]);
  }

  private get spot(): { x: number; z: number } {
    return { x: this.x, z: this.z };
  }

  private appear(people: readonly PlayerState[]): void {
    for (let i = 0; i < 40; i++) {
      const spot = this.floor.middle(this.floor.pick(this.random));
      Object.assign(this, spot);
      if (people.every((one) => Math.hypot(one.x - spot.x, one.z - spot.z) > FAR_FROM_PEOPLE)) break;
    }
    this.health = HEALTH;
    this.backAt = 0;
    this.waypoint = null;
  }

  /** Tiro por perto chama a atenção dele. */
  hear(at: { x: number; z: number }, tick: number): void {
    if (this.backAt > 0 || tick < this.calmUntil || Math.hypot(at.x - this.x, at.z - this.z) > HEARING) return;
    this.goal = this.floor.cellAt(at);
    this.huntUntil = Math.max(this.huntUntil, tick + STUBBORN);
  }

  /** Levou bala. Se foi a última que aguentava, some, e devolve onde. */
  shoot(ray: Ray, limit: number, damage: number, tick: number): Point | null {
    if (this.backAt > 0) return null;
    const found = tracePlayer(ray, { x: this.x, y: 0, z: this.z }, BODY.height);
    if (!found || found.distance > limit) return null;
    this.health -= damage;
    this.huntUntil = tick + STUBBORN;
    if (this.health > 0) return null;
    this.backAt = tick + GONE;
    return { x: this.x, y: 1.2, z: this.z };
  }

  private sees(body: PlayerState): boolean {
    const [dx, dy, dz] = [body.x - this.x, body.y + 1 - BODY.eye, body.z - this.z];
    const length = Math.hypot(dx, dy, dz) || 1;
    if (length > SIGHT) return false;
    return traceWorld(this.world, { x: this.x, y: BODY.eye, z: this.z, dx: dx / length, dy: dy / length, dz: dz / length }, length) >= length - 0.3;
  }

  step(tick: number, fighters: readonly Fighter[], referee: Referee): Pick<Verdict, 'hits' | 'kills'> {
    const outcome: Pick<Verdict, 'hits' | 'kills'> = { hits: [], kills: [] };
    const alive = fighters.filter(({ body, combat }) => body && combat.health > 0);
    if (this.backAt > 0) {
      if (tick >= this.backAt) this.appear(alive.map(({ body }) => body!));
      return outcome;
    }
    if (tick % THINK === 0) this.think(tick, alive.filter(({ shieldUntil }) => tick >= shieldUntil));
    this.walk(tick);
    const caught = tick >= this.calmUntil && alive.find(({ body }) => Math.hypot(body!.x - this.x, body!.z - this.z) < BODY.reach && body!.y < BODY.height && this.sees(body!));
    if (caught) {
      referee.hurt(outcome, caught.id, caught, COMBAT.health, JANITOR_WEAPON, false, tick);
      if (outcome.hits.length > 0) this.calmUntil = tick + FULL;
    }
    return outcome;
  }

  private think(tick: number, people: readonly Fighter[]): void {
    const here = this.floor.cellAt(this.spot);
    const gap = ({ body }: Fighter) => Math.hypot(body!.x - this.x, body!.z - this.z);
    const [prey] = tick < this.calmUntil ? [] : people.filter(({ body }) => this.sees(body!)).sort((a, b) => gap(a) - gap(b));
    if (prey) {
      this.goal = this.floor.cellAt(prey.body!);
      this.huntUntil = tick + STUBBORN;
    } else if (here === this.goal) this.goal = this.floor.pick(this.random);
    if (prey && gap(prey) < LUNGE) {
      this.waypoint = { x: prey.body!.x, z: prey.body!.z };
      this.lunging = true;
      return;
    }
    if (this.floor.stepToward(here, this.goal) === null) this.goal = this.floor.pick(this.random);
    // Sempre termina o quadradinho antes de virar, senão corta a quina da parede.
    if (!this.waypoint || this.lunging) this.waypoint = this.floor.middle(here);
    this.lunging = false;
  }

  private walk(tick: number): void {
    if (!this.waypoint) return;
    const [dx, dz] = [this.waypoint.x - this.x, this.waypoint.z - this.z];
    const left = Math.hypot(dx, dz);
    const pace = (this.hunting(tick) ? SPEED.hunting : SPEED.roaming) * TICK;
    if (left > 0.01) this.yaw = Math.atan2(-dx, -dz);
    if (left <= pace) {
      Object.assign(this, this.waypoint);
      const next = this.floor.stepToward(this.floor.cellAt(this.spot), this.goal);
      this.waypoint = next === null ? null : this.floor.middle(next);
      return;
    }
    this.x += (dx / left) * pace;
    this.z += (dz / left) * pace;
  }

  private hunting(tick: number): boolean {
    return tick < this.huntUntil && tick >= this.calmUntil;
  }

  view(tick: number): JanitorView {
    const state = this.backAt > 0 ? JANITOR_STATE.gone : this.hunting(tick) ? JANITOR_STATE.hunting : JANITOR_STATE.roaming;
    return [round(this.x), 0, round(this.z), round(this.yaw), state];
  }
}
