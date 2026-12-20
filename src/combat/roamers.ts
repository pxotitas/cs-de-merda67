import type { GameMap } from '../map/types';
import { ROAMER_PICTURES } from '../render/materials';
import { PICTURES } from '../render/pictureNames';
import { findFloor } from '../sim/collision';
import { COMBAT, TICK, TICK_RATE } from '../sim/config';
import { tracePlayer, traceWorld, type Ray } from '../sim/hitscan';
import type { World } from '../sim/types';
import type { Point } from './blast';
import { NEXTBOT_BODY as BODY, NEXTBOT_STATE, NEXTBOT_WEAPON, type NextbotView } from './nextbot';
import type { Fighter, Referee, Verdict } from './referee';

/** Passeando, sem pressa, e atrás de alguém. Correndo a toda dá pra fugir, andando não. */
const PACE = { stroll: 2.1, chase: 4.7 };
const HEALTH = 500;
/** Enxerga até tantos metros, e só na frente, a não ser que a pessoa esteja colada. */
const SIGHT = { far: 26, near: 5, front: -0.1 };
/** Perdeu de vista: vai até onde viu por último e, depois disto, desiste. */
const MEMORY = 4 * TICK_RATE;
const FULL = 2 * TICK_RATE;
const BACK = 25 * TICK_RATE;
const THINK = 8;
/** Dois pontos se ligam se um enxerga o outro a esta distância. */
const LINK = 30;
const ELBOW = 0.65;
const ARRIVED = 0.5;
/** Ninguém volta na cara de quem está jogando. */
const FAR_ENOUGH = 18;
const round = (n: number) => Math.round(n * 100) / 100;
const gapOf = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

interface Roamer {
  picture: number;
  at: Point;
  facing: Point;
  health: number;
  goal: number;
  came: number;
  prey: number;
  lastSeen: Point | null;
  seenAt: number;
  calmUntil: number;
  /** Tick em que volta, ou 0 se está solto. */
  backAt: number;
}

/** As imagens que passeiam sozinhas pelo mapa e correm atrás de quem enxergam. Só o host usa. */
export class Roamers {
  private readonly points: readonly Point[];
  private links: readonly (readonly number[])[] | null = null;
  private readonly list: Roamer[];

  constructor(map: GameMap, private readonly world: World, private readonly random: () => number = Math.random) {
    this.points = (map.patrol ?? []).map(([x, z]) => ({ x, y: (findFloor(world.solid, x, z, 0.5, -1) ?? 0) + BODY.middle, z }));
    this.list = this.points.length === 0 ? [] : ROAMER_PICTURES.map((_, picture) => {
      const start = Math.floor(((picture + 0.5) / ROAMER_PICTURES.length) * this.points.length);
      return { picture, at: { ...this.points[start] }, facing: { x: 0, y: 0, z: 1 }, health: HEALTH, goal: start, came: start, prey: -1, lastSeen: null, seenAt: 0, calmUntil: 0, backAt: 0 };
    });
  }

  private clear(from: Point, to: Point, length = gapOf(from, to)): boolean {
    if (length < 0.1) return true;
    const ray = { ...from, dx: (to.x - from.x) / length, dy: (to.y - from.y) / length, dz: (to.z - from.z) / length };
    return traceWorld(this.world, ray, length) >= length - 0.2;
  }

  /** Passa com folga dos dois lados, e não só raspando na quina. */
  private open(from: Point, to: Point): boolean {
    const length = gapOf(from, to) || 1;
    const aside = { x: (-(to.z - from.z) / length) * ELBOW, z: ((to.x - from.x) / length) * ELBOW };
    return [-1, 0, 1].every((side) => {
      const shift = ({ x, y, z }: Point) => ({ x: x + aside.x * side, y, z: z + aside.z * side });
      return this.clear(shift(from), shift(to));
    });
  }

  /** Só calcula na primeira vez, e só em mapa que tem ronda. */
  private get roads(): readonly (readonly number[])[] {
    return (this.links ??= this.points.map((from, i) => this.points.flatMap((to, j) => (i !== j && gapOf(from, to) < LINK && this.open(from, to) ? [j] : []))));
  }

  /** Devolve onde uma delas sumiu, se este tiro foi o último que ela aguentava. */
  shoot(ray: Ray, limit: number, damage: number, shooter: number, tick: number): Point | null {
    for (const one of this.list) {
      if (one.backAt > 0) continue;
      const found = tracePlayer(ray, { ...one.at, y: one.at.y - BODY.middle }, BODY.height);
      if (!found || found.distance > limit) continue;
      one.health -= damage;
      // Cutucou, acordou.
      Object.assign(one, { prey: shooter, lastSeen: { x: ray.x, y: ray.y, z: ray.z }, seenAt: tick });
      if (one.health > 0) return null;
      one.backAt = tick + BACK;
      return { ...one.at };
    }
    return null;
  }

  step(tick: number, fighters: readonly Fighter[], referee: Referee): Pick<Verdict, 'hits' | 'kills'> {
    const outcome: Pick<Verdict, 'hits' | 'kills'> = { hits: [], kills: [] };
    const people = fighters.filter(({ body, combat, shieldUntil }) => body && combat.health > 0 && tick >= shieldUntil);
    for (const one of this.list) {
      if (one.backAt > 0) {
        if (tick >= one.backAt) this.comeBack(one, people);
        continue;
      }
      if (tick < one.calmUntil) continue;
      if ((tick + one.picture) % THINK === 0) this.look(one, people, tick);
      this.walk(one, tick);
      this.bite(one, people, referee, outcome, tick);
    }
    return outcome;
  }

  private look(one: Roamer, people: readonly Fighter[], tick: number): void {
    const seen = people
      .map((person) => ({ id: person.id, at: { x: person.body!.x, y: person.body!.y + 1, z: person.body!.z } }))
      .map((person) => ({ ...person, gap: gapOf(person.at, one.at) }))
      .filter(({ at, gap }) => {
        const ahead = ((at.x - one.at.x) * one.facing.x + (at.z - one.at.z) * one.facing.z) / (gap || 1);
        return gap < SIGHT.far && (gap < SIGHT.near || one.prey >= 0 || ahead > SIGHT.front) && this.clear(one.at, at, gap);
      })
      .sort((a, b) => a.gap - b.gap)[0];
    if (seen) Object.assign(one, { prey: seen.id, lastSeen: seen.at, seenAt: tick });
    else if (one.prey >= 0 && tick > one.seenAt + MEMORY) {
      Object.assign(one, { prey: -1, lastSeen: null });
      one.goal = this.nearest(one.at);
    }
  }

  /** O ponto da ronda mais perto que dá pra ver daqui. Sem nenhum, o mais perto de todos, atravessando parede. */
  private nearest(at: Point): number {
    const order = this.points.map((_, i) => i).sort((a, b) => gapOf(this.points[a], at) - gapOf(this.points[b], at));
    return order.find((i) => this.clear(at, this.points[i])) ?? order[0];
  }

  private walk(one: Roamer, tick: number): void {
    const chasing = one.prey >= 0 && one.lastSeen !== null;
    const to = chasing ? one.lastSeen! : this.points[one.goal];
    const left = gapOf(one.at, to);
    if (left < ARRIVED) {
      if (chasing) {
        if (tick > one.seenAt + THINK) one.seenAt = Math.min(one.seenAt, tick - MEMORY + TICK_RATE);
        return;
      }
      const roads = this.roads[one.goal];
      // Não dá meia-volta, a não ser em beco.
      const ahead = roads.filter((i) => i !== one.came);
      const next = (ahead.length > 0 ? ahead : roads)[Math.floor(this.random() * Math.max(1, (ahead.length || roads.length)))] ?? one.goal;
      one.came = one.goal;
      one.goal = next;
      return;
    }
    const step = Math.min(left, (chasing ? PACE.chase : PACE.stroll) * TICK);
    one.facing = { x: (to.x - one.at.x) / left, y: 0, z: (to.z - one.at.z) / left };
    one.at = { x: one.at.x + one.facing.x * step, y: one.at.y + ((to.y - one.at.y) / left) * step, z: one.at.z + one.facing.z * step };
  }

  private bite(one: Roamer, people: readonly Fighter[], referee: Referee, outcome: Pick<Verdict, 'hits' | 'kills'>, tick: number): void {
    const caught = people.find(({ body, combat }) => combat.health > 0 && Math.hypot(body!.x - one.at.x, body!.z - one.at.z) < BODY.reach && Math.abs(body!.y + 1 - one.at.y) < BODY.height / 2 + 0.5);
    if (!caught) return;
    const before = outcome.hits.length;
    referee.hurt(outcome, caught.id, caught, COMBAT.health * 10, NEXTBOT_WEAPON, false, tick, PICTURES.indexOf(ROAMER_PICTURES[one.picture]));
    if (outcome.hits.length === before) return;
    Object.assign(one, { calmUntil: tick + FULL, prey: -1, lastSeen: null, goal: this.nearest(one.at) });
  }

  private comeBack(one: Roamer, people: readonly Fighter[]): void {
    const far = this.points.map((_, i) => i).filter((i) => people.every(({ body }) => gapOf(this.points[i], body!) > FAR_ENOUGH));
    const spot = far.length > 0 ? far[Math.floor(this.random() * far.length)] : one.goal;
    Object.assign(one, { at: { ...this.points[spot] }, goal: spot, came: spot, health: HEALTH, prey: -1, lastSeen: null, backAt: 0 });
  }

  view(): NextbotView[] {
    return this.list.filter(({ backAt }) => backAt === 0).map(({ at, picture, prey }) => [round(at.x), round(at.y - BODY.middle), round(at.z), picture, prey >= 0 ? NEXTBOT_STATE.chasing : NEXTBOT_STATE.strolling]);
  }
}
