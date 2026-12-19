import type { Point } from '../combat/blast';
import type { GameMap, Spawn } from '../map/types';
import { TICK_RATE } from '../sim/config';
import type { PlayerState } from '../sim/types';
import type { Track, TrackSpot } from '../sim/track';
import { boxesOf } from './boxes';
import { drawItem, ITEMS, type ItemId } from './items';
import { RACE_PHASE, type HitView, type RaceView, type RacerView } from './raceView';
import { Things } from './things';

const GRID_TICKS = Math.round(4.2 * TICK_RATE);
const WAIT_TICKS = 25 * TICK_RATE;
/** Depois que o primeiro chega, os outros têm este tempo. */
const LAST_CALL = 35 * TICK_RATE;
const PODIUM = 10 * TICK_RATE;
const BOX = { reach: 1.7, backTicks: 3 * TICK_RATE, tall: 2.2 };
const ROLL_TICKS = Math.round(1.3 * TICK_RATE);
const SPIN_TICKS = Math.round(1.15 * TICK_RATE);
/** Depois de rodar, ninguém acerta de novo por um tempo. */
const MERCY_TICKS = Math.round(2.4 * TICK_RATE);
const EFFECT = { pimenta: Math.round(1.5 * TICK_RATE), guarana: 7 * TICK_RATE };
const BUMP = { reach: 1.45, push: 0.7 };
const HIT_REPEAT = 30;
/** Ninguém anda isto num tick: foi resgate de queda. */
const LEAP = 20;

/** Quem corre, e as teclas que importam pros itens. */
export interface Racer {
  id: number;
  body: PlayerState;
  fire: boolean;
  backward: boolean;
}

interface Record {
  slot: number;
  /** Metros andados desde a linha. Começa negativo, atrás dela. */
  gone: number;
  along: number;
  item: number;
  readyAt: number;
  held: boolean;
  safeUntil: number;
  finishedAt: number;
}

/** Uma corrida de kart: largada, voltas, colocação, caixas e itens. Só o host usa. */
export class Race {
  onBoom: (at: Point) => void = () => {};
  /** kind é a posição em ITEMS. */
  onHit: (attacker: number, victim: number) => void = () => {};
  private readonly records = new Map<number, Record>();
  private readonly things: Things;
  private readonly boxes: readonly TrackSpot[];
  private readonly backAt: number[];
  private readonly hits: { view: HitView; until: number }[] = [];
  private serial = 1;
  private waitingSince = 0;
  private firstAt = 0;
  private overAt = 0;

  constructor(private readonly map: GameMap, private readonly track: Track, private readonly laps: number, private startedAt: number, private readonly random: () => number = Math.random) {
    this.things = new Things(track);
    this.boxes = boxesOf(map.id, track);
    this.backAt = this.boxes.map(() => 0);
  }

  isHeld(tick: number): boolean {
    return tick < this.startedAt + GRID_TICKS;
  }

  /** Segura a largada enquanto alguém ainda está carregando a pista, mas não pra sempre. */
  wait(tick: number): void {
    if (this.records.size > 0) this.waitingSince ||= tick;
    if (this.isHeld(tick) && (this.waitingSince === 0 || tick < this.waitingSince + WAIT_TICKS)) this.startedAt = tick;
  }

  /** Acabou de mostrar o resultado: hora da próxima. */
  isDone(tick: number): boolean {
    return this.overAt > 0 && tick >= this.overAt + PODIUM;
  }

  /** A vaga de largada de quem acabou de chegar. */
  enlist(id: number): Spawn {
    const taken = new Set([...this.records.values()].map(({ slot }) => slot));
    const slot = this.records.get(id)?.slot ?? Math.max(0, this.map.spawns.findIndex((_, i) => !taken.has(i)));
    const spawn = this.map.spawns[slot];
    const along = this.track.locate(spawn.x, spawn.y, spawn.z).along;
    this.records.set(id, { slot, gone: this.track.gap(0, along), along, item: 0, readyAt: 0, held: true, safeUntil: 0, finishedAt: 0 });
    return spawn;
  }

  leave(id: number): void {
    this.records.delete(id);
  }

  /** Quem chegou vem primeiro, e depois quem andou mais. */
  private ranking(): number[] {
    return [...this.records]
      .sort(([, a], [, b]) => (a.finishedAt || Infinity) - (b.finishedAt || Infinity) || b.gone - a.gone)
      .map(([id]) => id);
  }

  step(tick: number, racers: readonly Racer[]): void {
    for (const racer of racers) this.advance(racer, tick);
    if (!this.isHeld(tick)) {
      const ranking = this.ranking();
      for (const racer of racers) {
        this.pick(racer, ranking, tick);
        this.trigger(racer, racers, ranking, tick);
      }
      this.things.step(tick, racers, (attacker, victim, kind) => this.strike(attacker, victim, kind, racers, tick), (at) => this.onBoom({ x: at.x, y: at.y + 0.4, z: at.z }));
    }
    racers.forEach((one, i) => racers.slice(i + 1).forEach((other) => this.bump(one, other, racers, tick)));
    while (this.hits.length > 0 && this.hits[0].until <= tick) this.hits.shift();
    const everyone = this.records.size > 0 && [...this.records.values()].every(({ finishedAt }) => finishedAt > 0);
    if (this.overAt === 0 && this.firstAt > 0 && (everyone || tick >= this.firstAt + LAST_CALL)) this.overAt = tick;
  }

  private advance({ id, body }: Racer, tick: number): void {
    const record = this.records.get(id);
    if (!record) return;
    const { along } = this.track.locate(body.x, body.y, body.z);
    const moved = this.track.gap(record.along, along);
    record.along = along;
    if (Math.abs(moved) < LEAP) record.gone += moved;
    if (record.finishedAt > 0 || record.gone < this.laps * this.track.length) return;
    record.finishedAt = tick;
    this.firstAt ||= tick;
  }

  private pick({ id, body }: Racer, ranking: readonly number[], tick: number): void {
    const record = this.records.get(id);
    if (!record) return;
    const found = this.boxes.findIndex((box, i) => tick >= this.backAt[i] && Math.hypot(box.x - body.x, box.z - body.z) < BOX.reach && Math.abs(box.y - body.y) < BOX.tall);
    if (found < 0) return;
    this.backAt[found] = tick + BOX.backTicks;
    if (record.item > 0 || record.finishedAt > 0) return;
    const late = ranking.length > 1 ? ranking.indexOf(id) / (ranking.length - 1) : 0.5;
    record.item = drawItem(late, this.random()) + 1;
    record.readyAt = tick + ROLL_TICKS;
  }

  private trigger(racer: Racer, racers: readonly Racer[], ranking: readonly number[], tick: number): void {
    const { id, body, fire, backward } = racer;
    const record = this.records.get(id);
    if (!record) return;
    const pressed = fire && !record.held;
    record.held = fire;
    if (!pressed || record.item === 0 || tick < record.readyAt || body.spin > 0) return;
    const item: ItemId = ITEMS[record.item - 1].id;
    record.item = 0;
    const way = backward ? -1 : 1;
    const ahead = ranking.slice(0, ranking.indexOf(id));
    switch (item) {
      case 'pimenta':
        body.boost = Math.max(body.boost, EFFECT.pimenta);
        break;
      case 'guarana':
        body.star = EFFECT.guarana;
        break;
      case 'esterco':
        this.things.drop(racer, tick);
        break;
      case 'fardo':
        this.things.roll(racer, way, tick);
        break;
      case 'galinha':
        this.things.release(racer, ahead.at(-1) ?? -1, tick);
        break;
      case 'bombona':
        this.things.lob(racer, way, tick);
        break;
      case 'trovao':
        for (const victim of ahead) this.strike(id, victim, ITEMS.findIndex((one) => one.id === item), racers, tick);
    }
  }

  private strike(attacker: number, victim: number, kind: number, racers: readonly Racer[], tick: number): void {
    const record = this.records.get(victim);
    const body = racers.find(({ id }) => id === victim)?.body;
    if (!record || !body || body.star > 0 || tick < record.safeUntil) return;
    Object.assign(body, { spin: SPIN_TICKS, boost: 0, drift: 0, vx: body.vx * 0.35, vz: body.vz * 0.35 });
    record.safeUntil = tick + MERCY_TICKS;
    this.hits.push({ view: [this.serial++, attacker, victim, kind], until: tick + HIT_REPEAT });
    if (attacker !== victim) this.onHit(attacker, victim);
  }

  private bump(a: Racer, b: Racer, racers: readonly Racer[], tick: number): void {
    const [dx, dz] = [b.body.x - a.body.x, b.body.z - a.body.z];
    const gap = Math.hypot(dx, dz) || 1;
    const deep = BUMP.reach - gap;
    if (deep <= 0 || Math.abs(a.body.y - b.body.y) > 1.2) return;
    const star = ITEMS.findIndex(({ id }) => id === 'guarana');
    if (a.body.star > 0) this.strike(a.id, b.id, star, racers, tick);
    if (b.body.star > 0) this.strike(b.id, a.id, star, racers, tick);
    const [nx, nz] = [dx / gap, dz / gap];
    a.body.x -= (nx * deep) / 2;
    a.body.z -= (nz * deep) / 2;
    b.body.x += (nx * deep) / 2;
    b.body.z += (nz * deep) / 2;
    const closing = (a.body.vx - b.body.vx) * nx + (a.body.vz - b.body.vz) * nz;
    if (closing <= 0) return;
    a.body.vx -= nx * closing * BUMP.push;
    a.body.vz -= nz * closing * BUMP.push;
    b.body.vx += nx * closing * BUMP.push;
    b.body.vz += nz * closing * BUMP.push;
  }

  view(tick: number): RaceView {
    const tenths = (ticks: number) => Math.max(0, Math.round((ticks * 10) / TICK_RATE));
    const green = this.startedAt + GRID_TICKS;
    const phase = this.overAt > 0 ? RACE_PHASE.over : this.isHeld(tick) ? RACE_PHASE.grid : RACE_PHASE.racing;
    const clock = phase === RACE_PHASE.grid ? green - tick : phase === RACE_PHASE.racing ? tick - green : this.overAt + PODIUM - tick;
    const ranking = this.ranking();
    const racers = ranking.map((id, place): RacerView => {
      const { gone, item, readyAt, finishedAt } = this.records.get(id)!;
      const lap = Math.min(this.laps, Math.max(1, Math.floor(gone / this.track.length) + 1));
      return [id, lap, place + 1, item, Number(item > 0 && tick < readyAt), finishedAt ? Math.max(1, tenths(finishedAt - green)) : 0, Math.round(gone)];
    });
    const taken = this.backAt.reduce((bits, back, i) => (tick < back ? bits + 2 ** i : bits), 0);
    return [phase, tenths(clock), this.laps, taken, racers, this.things.view(), this.hits.map(({ view }) => view)];
  }
}
