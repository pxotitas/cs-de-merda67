import type { Point } from '../combat/blast';
import { TICK, TICK_RATE } from '../sim/config';
import type { PlayerState } from '../sim/types';
import type { Track } from '../sim/track';
import { itemIndex } from './items';
import type { ThingView } from './raceView';

const DROP = { behind: 2.3, life: 60 * TICK_RATE, reach: 1.35 };
const BALE = { speed: 49, life: 7 * TICK_RATE, reach: 1.5, ahead: 2.4 };
const HEN = { speed: 46, life: 12 * TICK_RATE, reach: 1.5, ahead: 2.2, sidestep: 13, sniff: 20 };
const BOMB = { speed: 45, slowing: 33, fuse: Math.round(1.5 * TICK_RATE), reach: 1.4, radius: 5.5, ahead: 2.4 };
/** Quem jogou tem este tempo pra sair de perto. */
const SAFE_TICKS = 25;
const TALL = 2;
const round = (n: number) => Math.round(n * 100) / 100;

const KIND = { esterco: itemIndex('esterco'), fardo: itemIndex('fardo'), galinha: itemIndex('galinha'), bombona: itemIndex('bombona') };

interface Thing extends Point {
  id: number;
  kind: number;
  owner: number;
  vx: number;
  vz: number;
  bornAt: number;
  endsAt: number;
  /** De quem a galinha corre atrás, ou -1. */
  prey: number;
}

export interface Runner {
  id: number;
  body: PlayerState;
}

/** O que está solto na pista. Só o host usa. */
export class Things {
  private list: Thing[] = [];
  private nextId = 1;

  constructor(private readonly track: Track) {}

  private add(kind: number, owner: Runner, way: 1 | -1, ahead: number, speed: number, life: number, tick: number, prey = -1): void {
    const { body } = owner;
    const [fx, fz] = [-Math.sin(body.heading) * way, -Math.cos(body.heading) * way];
    this.list.push({ id: this.nextId++, kind, owner: owner.id, x: body.x + fx * ahead, y: body.y, z: body.z + fz * ahead, vx: fx * speed, vz: fz * speed, bornAt: tick, endsAt: tick + life, prey });
  }

  drop(owner: Runner, tick: number): void {
    this.add(KIND.esterco, owner, -1, DROP.behind, 0, DROP.life, tick);
  }

  roll(owner: Runner, way: 1 | -1, tick: number): void {
    this.add(KIND.fardo, owner, way, BALE.ahead, BALE.speed, BALE.life, tick);
  }

  release(owner: Runner, prey: number, tick: number): void {
    this.add(KIND.galinha, owner, 1, HEN.ahead, HEN.speed, HEN.life, tick, prey);
  }

  lob(owner: Runner, way: 1 | -1, tick: number): void {
    this.add(KIND.bombona, owner, way, BOMB.ahead, BOMB.speed, BOMB.fuse, tick);
  }

  /** hit: chamado pra cada kart acertado. boom: onde a bombona estourou. */
  step(tick: number, runners: readonly Runner[], hit: (attacker: number, victim: number, kind: number) => void, boom: (at: Point) => void): void {
    this.list = this.list.filter((thing) => {
      if (thing.kind === KIND.galinha) this.chase(thing, runners);
      const held = this.move(thing);
      const reach = thing.kind === KIND.esterco ? DROP.reach : thing.kind === KIND.bombona ? BOMB.reach : BALE.reach;
      const struck = runners.find(({ id, body }) =>
        (id !== thing.owner || tick - thing.bornAt > SAFE_TICKS) && Math.hypot(body.x - thing.x, body.z - thing.z) < reach && Math.abs(body.y - thing.y) < TALL);
      const done = struck !== undefined || !held || tick >= thing.endsAt;
      if (!done) return true;
      if (thing.kind === KIND.bombona && held) {
        boom(thing);
        for (const { id, body } of runners) if (Math.hypot(body.x - thing.x, body.z - thing.z) < BOMB.radius && Math.abs(body.y - thing.y) < TALL * 2) hit(thing.owner, id, thing.kind);
      } else if (struck) hit(thing.owner, struck.id, thing.kind);
      return false;
    });
  }

  /** Corre pela pista até chegar perto, e aí vai direto no alvo. */
  private chase(thing: Thing, runners: readonly Runner[]): void {
    const prey = runners.find(({ id }) => id === thing.prey)?.body;
    const here = this.track.locate(thing.x, thing.y, thing.z);
    const close = prey && Math.hypot(prey.x - thing.x, prey.z - thing.z) < HEN.sniff;
    const aim = close ? prey : this.track.at(here.along + 6, here.side * 0.6);
    const [dx, dz] = [aim.x - thing.x, aim.z - thing.z];
    const size = Math.hypot(dx, dz) || 1;
    thing.vx = (dx / size) * HEN.speed;
    thing.vz = (dz / size) * HEN.speed;
  }

  /** Anda e quica no muro. Devolve false se caiu da pista. */
  private move(thing: Thing): boolean {
    if (thing.kind === KIND.bombona) {
      const speed = Math.hypot(thing.vx, thing.vz);
      const slower = speed === 0 ? 0 : Math.max(0, speed - BOMB.slowing * TICK) / speed;
      thing.vx *= slower;
      thing.vz *= slower;
    }
    thing.x += thing.vx * TICK;
    thing.z += thing.vz * TICK;
    const { width, shoulder, walled } = this.track.plan;
    const place = this.track.locate(thing.x, thing.y, thing.z);
    thing.y = place.y;
    const over = Math.abs(place.side) - (width / 2 + shoulder - 0.5);
    if (over <= 0) return true;
    if (!walled) return false;
    const out = Math.sign(place.side);
    const [nx, nz] = [place.dz * out, -place.dx * out];
    thing.x += nx * over;
    thing.z += nz * over;
    const into = thing.vx * nx + thing.vz * nz;
    if (into < 0) {
      thing.vx -= 2 * nx * into;
      thing.vz -= 2 * nz * into;
    }
    return true;
  }

  view(): ThingView[] {
    return this.list.map(({ id, kind, x, y, z }) => [id, kind, round(x), round(y), round(z)]);
  }
}
