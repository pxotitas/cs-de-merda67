import { faceOf, pickPosters, POSTER_SIZE } from '../map/posters';
import { PICTURES } from '../render/pictureNames';
import type { GameMap } from '../map/types';
import { COMBAT, TICK, TICK_RATE } from '../sim/config';
import { tracePlayer, traceWorld, type Ray } from '../sim/hitscan';
import type { PlayerState, World } from '../sim/types';
import { weaponIndex } from '../sim/weapons';
import type { Point } from './blast';
import type { Fighter, Referee, Verdict } from './referee';

export const NEXTBOT_WEAPON = weaponIndex('nextbot');
export const NEXTBOT_STATE = { leaving: 0, chasing: 1, strolling: 2 } as const;
/** x, y e z dos pés, de qual quadro saiu e o que está fazendo. */
export type NextbotView = [x: number, y: number, z: number, poster: number, state: number];
export const NEXTBOT_LENGTH = 5;

export const NEXTBOT_BODY = { height: 2.2, middle: 1.1, reach: 1.05 };
const BODY = NEXTBOT_BODY;
const HEALTH = 600;
/** Sai do quadro neste tempo, gritando. Dá pra correr. */
const LEAVING = Math.round(1.3 * TICK_RATE);
const LIFE = 32 * TICK_RATE;
/** Começa mais lento que quem corre e termina mais rápido. */
const SPEED = { start: 3.4, most: 5.6, ramp: 18 * TICK_RATE };
/** Depois de pegar alguém, respira. */
const FULL = Math.round(1.5 * TICK_RATE);
const THINK = 10;
/** Rastro de quem ele persegue: é por onde ele dá a volta na parede. */
const CRUMB = { gap: 0.6, most: 240 };
/** Sem rastro nem visão por tanto tempo, vai reto, atravessando o que tiver na frente. */
const LOST = 3 * TICK_RATE;
/** O quadro fica colado na parede, então o tiro para um pouco depois dele. */
const SLACK = 0.25;
const round = (n: number) => Math.round(n * 100) / 100;

const chestOf = ({ x, y, z }: PlayerState): Point => ({ x, y: y + 1, z });

/** Atirou num quadro, a imagem sai da parede e corre atrás de todo mundo. Um por vez. Só o host usa. */
export class Nextbot {
  private readonly faces: readonly ReturnType<typeof faceOf>[];
  private readonly images: readonly number[];
  private poster = -1;
  private at: Point = { x: 0, y: 0, z: 0 };
  private health = 0;
  private bornAt = 0;
  private calmUntil = 0;
  private prey = -1;
  private seenAt = 0;
  private crumbs: Point[] = [];

  constructor(map: GameMap, private readonly world: World, seed: number) {
    const posters = pickPosters(map, seed);
    this.faces = posters.map(faceOf);
    this.images = posters.map(({ image }) => PICTURES.findIndex((name) => name === image));
  }

  private posterHit(ray: Ray, limit: number): number {
    return this.faces.findIndex(({ x, y, z, nx, nz }) => {
      const toward = ray.dx * nx + ray.dz * nz;
      if (toward >= 0) return false;
      const distance = ((x - ray.x) * nx + (z - ray.z) * nz) / toward;
      if (distance < 0 || distance > limit + SLACK) return false;
      const aside = (ray.x + ray.dx * distance - x) * nz - (ray.z + ray.dz * distance - z) * nx;
      return Math.max(Math.abs(aside), Math.abs(ray.y + ray.dy * distance - y)) < POSTER_SIZE / 2;
    });
  }

  /** Um tiro passou. Se acertou um quadro, solta o bicho. Se acertou o bicho e foi o último que ele aguentava, devolve onde. */
  shoot(ray: Ray, limit: number, damage: number, shooter: number, tick: number): Point | null {
    if (this.poster < 0) {
      const poster = this.posterHit(ray, limit);
      if (poster >= 0) this.release(poster, shooter, tick);
      return null;
    }
    const found = tracePlayer(ray, this.feet, BODY.height);
    if (!found || found.distance > limit) return null;
    this.health -= damage;
    if (this.health > 0) return null;
    this.poster = -1;
    return { ...this.at };
  }

  private get feet(): Point {
    return { ...this.at, y: this.at.y - BODY.middle };
  }

  private release(poster: number, shooter: number, tick: number): void {
    const { x, y, z, nx, nz } = this.faces[poster];
    Object.assign(this, { poster, at: { x: x + nx * 0.8, y, z: z + nz * 0.8 }, health: HEALTH, bornAt: tick, calmUntil: tick + LEAVING, prey: shooter, seenAt: tick, crumbs: [] });
  }

  private sees(to: Point): boolean {
    const [dx, dy, dz] = [to.x - this.at.x, to.y - this.at.y, to.z - this.at.z];
    const length = Math.hypot(dx, dy, dz) || 1;
    return traceWorld(this.world, { ...this.at, dx: dx / length, dy: dy / length, dz: dz / length }, length) >= length - 0.2;
  }

  step(tick: number, fighters: readonly Fighter[], referee: Referee): Pick<Verdict, 'hits' | 'kills'> {
    const outcome: Pick<Verdict, 'hits' | 'kills'> = { hits: [], kills: [] };
    if (this.poster < 0) return outcome;
    if (tick >= this.bornAt + LIFE) {
      this.poster = -1;
      return outcome;
    }
    if (tick < this.calmUntil) return outcome;
    const people = fighters.filter(({ body, combat, shieldUntil }) => body && combat.health > 0 && tick >= shieldUntil);
    if (tick % THINK === 0) this.choose(people);
    const prey = people.find(({ id }) => id === this.prey);
    if (!prey) return outcome;
    this.follow(chestOf(prey.body!), tick);
    const caught = people.find(({ body }) => {
      const chest = chestOf(body!);
      return Math.hypot(chest.x - this.at.x, chest.z - this.at.z) < BODY.reach && Math.abs(chest.y - this.at.y) < BODY.height / 2 + 0.5;
    });
    if (caught) {
      referee.hurt(outcome, caught.id, caught, COMBAT.health, NEXTBOT_WEAPON, false, tick, this.images[this.poster]);
      if (outcome.hits.length > 0) this.calmUntil = tick + FULL;
    }
    return outcome;
  }

  /** Prefere quem está vendo. Sem ver ninguém, segue o rastro de quem já perseguia. */
  private choose(people: readonly Fighter[]): void {
    const gap = ({ body }: Fighter) => Math.hypot(body!.x - this.at.x, body!.y - this.at.y, body!.z - this.at.z);
    const near = [...people].sort((a, b) => gap(a) - gap(b));
    const next = near.find(({ body }) => this.sees(chestOf(body!))) ?? (people.some(({ id }) => id === this.prey) ? undefined : near[0]);
    if (!next || next.id === this.prey) return;
    this.prey = next.id;
    this.crumbs = [];
  }

  private farthestSeen(): number {
    for (let i = this.crumbs.length - 1; i >= 0; i--) if (this.sees(this.crumbs[i])) return i;
    return -1;
  }

  private follow(chest: Point, tick: number): void {
    if (this.sees(chest)) {
      this.crumbs = [];
      this.seenAt = tick;
    }
    const last = this.crumbs.at(-1);
    if (!last || Math.hypot(chest.x - last.x, chest.y - last.y, chest.z - last.z) > CRUMB.gap) this.crumbs.push(chest);
    if (this.crumbs.length > CRUMB.most) this.crumbs.shift();
    // Corta caminho: pula pro ponto mais adiante do rastro que já dá pra ver.
    if (tick % THINK === 0) {
      const ahead = this.farthestSeen();
      if (ahead > 0) this.crumbs.splice(0, ahead);
      else if (ahead < 0 && tick > this.seenAt + LOST) this.crumbs = [chest];
      if (ahead >= 0) this.seenAt = tick;
    }
    const goal = this.crumbs[0];
    const [dx, dy, dz] = [goal.x - this.at.x, goal.y - this.at.y, goal.z - this.at.z];
    const left = Math.hypot(dx, dy, dz);
    const ramp = Math.min(1, (tick - this.bornAt) / SPEED.ramp);
    const pace = (SPEED.start + (SPEED.most - SPEED.start) * ramp) * TICK;
    if (left <= pace) {
      this.at = { ...goal };
      if (this.crumbs.length > 1) this.crumbs.shift();
      return;
    }
    this.at = { x: this.at.x + (dx / left) * pace, y: this.at.y + (dy / left) * pace, z: this.at.z + (dz / left) * pace };
  }

  view(tick: number): NextbotView | null {
    if (this.poster < 0) return null;
    const { x, y, z } = this.feet;
    return [round(x), round(y), round(z), this.poster, tick < this.bornAt + LEAVING ? NEXTBOT_STATE.leaving : NEXTBOT_STATE.chasing];
  }
}
