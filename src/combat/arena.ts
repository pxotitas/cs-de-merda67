import { BreakableField } from '../map/breakableField';
import { boundsOf, breakablesOf, breakOf, middleOf } from '../map/breaks';
import type { GameMap } from '../map/types';
import type { Knock } from '../net/protocol';
import type { Piece } from '../pieces';
import { damageOf, type Shot } from '../sim/combat';
import { BARREL, BLAST, PLAYER, TICK } from '../sim/config';
import { DRIVE } from '../sim/driveConfig';
import { heightOf } from '../sim/player';
import { tossAt, tossFrom, tossLands, type Toss } from '../sim/toss';
import type { Collider, World } from '../sim/types';
import { WEAPONS, weaponIndex, type BlastEffect } from '../sim/weapons';
import { blast, type Point } from './blast';
import { DROPS, Drops } from './drops';
import type { ShotEnd } from './events';
import { fly, fuseTicks, throwFrom, type Airborne } from './flight';
import type { Fighter, Referee, Verdict } from './referee';
import type { Target } from './trace';
import { warp } from './warp';

type Outcome = Pick<Verdict, 'hits' | 'kills'>;
type Placed = [id: number, kind: number, x: number, y: number, z: number];

interface Flying extends Airborne {
  id: number;
  weapon: number;
  owner: number;
  power: number;
  endsAt: number;
}

interface Blast extends Point {
  id: number;
  weapon: number;
  until: number;
}

const BARREL_WEAPON = weaponIndex('barril');
const CRUMBLE = weaponIndex('cacos');
const healthOf = (piece: Piece) => breakOf(piece)!.health;
/** O que esconde coisa dentro, e a chance. */
const luckOf = (piece: Piece) => {
  if (piece.kind === 'barrel') return BARREL.dropChance;
  const hollow = (piece.kind === 'fragile' && piece.look === 'caixote') || piece.kind === 'pot' || (piece.kind === 'prop' && piece.model === 'presente');
  return hollow ? BARREL.crateDropChance : 0;
};
/** Nada volta em cima de quem está a menos que isto. */
const ROOM = 0.6;
/** Por quantos ticks cada explosão continua nos snapshots. */
const REPEAT = 24;
const MAX_FLYING = 60;
/** Folga entre onde a bala parou e a peça que ela acertou. */
const TOUCH = 0.03;
/** Machuca só quem acerta em cheio, sem explosão em volta. */
const isDirect = (effect: BlastEffect) => effect === 'arrow' || effect === 'plasma';
const RAM_DAMAGE = 999;
const RAM_SLACK = 0.15;
/** Empurrão da explosão em metros por segundo, colado nela e na beirada. */
const BLAST_KNOCK = { near: 9, far: 3 };
const STILL = { x: 0, z: 0 };
/** Pra onde e com que velocidade a batida vinha. */
type Way = Pick<Point, 'x' | 'z'>;
const round = (n: number) => Math.round(n * 100) / 100;
const placed = (id: number, kind: number, { x, y, z }: Point): Placed => [id, kind, round(x), round(y), round(z)];

const gapTo = (box: Collider, at: Point) => Math.hypot(
  Math.max(box.minX - at.x, 0, at.x - box.maxX),
  Math.max(box.minY - at.y, 0, at.y - box.maxY),
  Math.max(box.minZ - at.z, 0, at.z - box.maxZ),
);

/** Tudo que se mexe no mapa além dos jogadores: foguete, granada, o que quebra e o que cai deles. Só o host usa. */
export class Arena {
  onBlast: (weapon: number, at: Point) => void = () => {};
  private readonly field: BreakableField;
  private readonly drops = new Drops();
  private readonly breakables: { piece: Piece; health: number; burstAt: number; backAt: number; owner: number }[];
  private flying: Flying[] = [];
  private blasts: Blast[] = [];
  private readonly knocks = new Map<number, Knock>();
  /** O que está no ar, girando, antes de se espatifar. */
  private readonly tossed = new Map<number, { toss: Toss; since: number; height: number }>();
  private nextId = 1;

  constructor(private readonly map: GameMap, private readonly world: World, private readonly referee: Referee) {
    this.field = new BreakableField(map, world);
    this.breakables = breakablesOf(map).map((piece) => ({ piece, health: healthOf(piece), burstAt: 0, backAt: 0, owner: -1 }));
  }

  launch(owner: Fighter, { weapon, rays: [ray], power }: Shot, tick: number): void {
    const spec = WEAPONS[weapon].projectile!;
    this.flying.push({ id: this.nextId++, weapon, owner: owner.id, power, endsAt: tick + fuseTicks(spec), ...throwFrom(this.world, ray, spec, power, owner.body) });
    if (this.flying.length > MAX_FLYING) this.flying.shift();
  }

  /** Bala que parou em algo quebrável machuca ele. */
  strike(shooter: number, { weapon, heavy, rays }: Shot, ends: readonly ShotEnd[], tick: number): void {
    const damage = damageOf({ weapon, heavy }, 'chest', 0);
    ends.forEach((end, i) => {
      if (end.surface !== 'wall') return;
      const ray = rays[i];
      const reach = Math.hypot(end.x - ray.x, end.y - ray.y, end.z - ray.z) + TOUCH;
      const struck = this.field.shells.breakables.findIndex((shell, n) => this.breakables[n].health > 0 && shell.trace(ray, reach) < reach);
      if (struck >= 0) this.damage(struck, damage, shooter, tick, 0);
    });
  }

  /** Carro passando por cima: tudo voa ou tomba pro lado em que ele ia. */
  ram(at: Point, driver: number, tick: number, way: Way): void {
    this.damageAt(at, DRIVE.radius + RAM_SLACK, RAM_DAMAGE, driver, tick, () => way);
  }

  private damageAt(at: Point, reach: number, damage: number, owner: number, tick: number, wayOf: (to: Point) => Way): void {
    this.field.bodies.forEach((boxes, i) => {
      const thing = this.breakables[i];
      if (thing.health <= 0) return;
      if (Math.min(...boxes.map((box) => gapTo(box, at))) > reach) return;
      const { knock, toss } = breakOf(thing.piece)!;
      if (knock) this.knock(i, wayOf(middleOf(boxes[0])), tick);
      else if (toss && damage >= thing.health) this.toss(i, wayOf(middleOf(boundsOf(boxes))), owner, tick);
      else this.damage(i, damage, owner, tick, thing.piece.kind === 'barrel' ? BARREL.chain : 0);
    });
  }

  private toss(index: number, { x, z }: Way, owner: number, tick: number): void {
    const box = boundsOf(this.field.bodies[index]);
    const knock: Knock = [index, round(Math.atan2(x, z)), round(Math.hypot(x, z))];
    Object.assign(this.breakables[index], { health: 0, owner, backAt: Infinity });
    this.knocks.set(index, knock);
    this.tossed.set(index, { toss: tossFrom({ ...middleOf(box), y: box.minY }, knock[1], knock[2]), since: tick, height: box.maxY - box.minY });
    this.refresh();
  }

  /** Caiu: barril explode onde bateu, e o resto só se espatifa, que os convidados mostram sozinhos. */
  private stepTossed(tick: number, fighters: readonly Fighter[], outcome: Outcome): void {
    for (const [index, { toss, since, height }] of this.tossed) {
      const age = (tick - since) * TICK;
      if (!tossLands(this.world.solid, toss, age, TICK, height)) continue;
      const thing = this.breakables[index];
      const at = tossAt(toss, age);
      this.tossed.delete(index);
      this.knocks.delete(index);
      thing.backAt = tick + BARREL.backTicks;
      if (thing.piece.kind === 'barrel') this.explode({ ...at, y: at.y + height / 2 }, BARREL_WEAPON, thing.owner, tick, fighters, outcome);
      this.spill(thing.piece, at, tick);
    }
  }

  private spill(piece: Piece, { x, y, z }: Point, tick: number): void {
    if (Math.random() < luckOf(piece)) this.drops.add(Math.floor(Math.random() * DROPS.length), x, y, z, tick);
  }

  /** Derrubou: não quebra nem explode, só deixa de ser parede. */
  private knock(index: number, { x, z }: Way, tick: number): void {
    const force = Math.hypot(x, z);
    Object.assign(this.breakables[index], { health: 0, backAt: tick + BARREL.backTicks });
    this.knocks.set(index, [index, round(Math.atan2(x, z)), round(force)]);
    this.refresh();
  }

  private damage(index: number, amount: number, owner: number, tick: number, delay: number): void {
    const thing = this.breakables[index];
    thing.health -= amount;
    if (thing.health > 0) return;
    thing.owner = owner;
    thing.burstAt = tick + delay;
  }

  step(tick: number, fighters: readonly Fighter[]): Outcome {
    const outcome: Outcome = { hits: [], kills: [] };
    this.flying = this.flying.filter((thing) => this.fly(thing, tick, fighters, outcome));
    this.stepTossed(tick, fighters, outcome);
    this.stepBreakables(tick, fighters, outcome);
    this.drops.step(tick, fighters);
    this.blasts = this.blasts.filter(({ until }) => tick < until);
    return outcome;
  }

  /** Devolve false quando o projétil acabou. */
  private fly(thing: Flying, tick: number, fighters: readonly Fighter[], outcome: Outcome): boolean {
    const spec = WEAPONS[thing.weapon].projectile!;
    if (thing.y < this.map.voidY) return false;
    if (tick >= thing.endsAt) return this.burst(thing, tick, fighters, outcome);
    const owner = fighters.find(({ id }) => id === thing.owner);
    const targets = fighters.flatMap(({ id, team, body, combat }): Target[] =>
      body && combat.health > 0 && id !== thing.owner && team !== owner?.team ? [{ id, x: body.x, y: body.y, z: body.z, height: heightOf(body) }] : [],
    );
    const found = fly(this.world, thing, spec, targets);
    if (!found) return true;
    const { hit } = found;
    if (isDirect(spec.effect) && hit) {
      const victim = fighters.find(({ id }) => id === hit.id)!;
      const scale = hit.part === 'head' ? BLAST.headArrow : hit.part === 'legs' ? 0.75 : 1;
      this.referee.hurt(outcome, thing.owner, victim, WEAPONS[thing.weapon].damage * thing.power * scale, thing.weapon, hit.part === 'head', tick);
    }
    return this.burst(thing, tick, fighters, outcome);
  }

  private burst(thing: Flying, tick: number, fighters: readonly Fighter[], outcome: Outcome): false {
    this.explode(thing, thing.weapon, thing.owner, tick, fighters, outcome);
    return false;
  }

  /** Mostra uma explosão que outra parte do jogo já julgou. */
  announce(at: Point, weapon: number, tick: number): void {
    this.blasts.push({ id: this.nextId++, weapon, x: at.x, y: at.y, z: at.z, until: tick + REPEAT });
    this.onBlast(weapon, { x: at.x, y: at.y, z: at.z });
  }

  private explode(at: Point, weapon: number, owner: number, tick: number, fighters: readonly Fighter[], outcome: Outcome): void {
    const { damage, projectile } = WEAPONS[weapon];
    this.announce(at, weapon, tick);
    if (isDirect(projectile!.effect)) {
      this.damageAt(at, 0.12, damage, owner, tick, () => STILL);
      return;
    }
    if (projectile!.effect === 'warp') this.travel(at, weapon, owner, tick, fighters);
    if (projectile!.push === 0) return;
    // Mola não é de time nenhum: joga todo mundo.
    const source = fighters.find(({ id }) => id === owner);
    for (const hit of blast(this.world, at, projectile!, damage, source, fighters)) {
      this.referee.hurt(outcome, owner, hit.fighter, hit.damage, weapon, false, tick);
    }
    if (damage > 0) this.damageAt(at, projectile!.radius * 0.8, damage, owner, tick, (to) => {
      const [x, z] = [to.x - at.x, to.z - at.z];
      const gap = Math.hypot(x, z) || 1;
      const force = Math.max(BLAST_KNOCK.far, BLAST_KNOCK.near * (1 - gap / projectile!.radius));
      return { x: (x / gap) * force, z: (z / gap) * force };
    });
  }

  /** Atalho: some daqui e aparece onde a porta caiu. */
  private travel(at: Point, weapon: number, owner: number, tick: number, fighters: readonly Fighter[]): void {
    const traveler = fighters.find(({ id }) => id === owner);
    if (!traveler?.body || traveler.combat.health <= 0) return;
    const { x, y, z } = traveler.body;
    if (warp(this.world, traveler.body, at)) this.announce({ x, y: y + 1, z }, weapon, tick);
  }

  private stepBreakables(tick: number, fighters: readonly Fighter[], outcome: Outcome): void {
    this.breakables.forEach((thing, i) => {
      if (thing.health > 0) return;
      const standing = breakOf(thing.piece)!.knock ? this.field.bodies[i].slice(0, 1) : this.field.bodies[i];
      const box = boundsOf(standing);
      const middle = middleOf(box);
      if (thing.health <= 0 && thing.burstAt > 0 && tick >= thing.burstAt) {
        thing.burstAt = 0;
        thing.backAt = tick + BARREL.backTicks;
        this.refresh();
        const explosive = thing.piece.kind === 'barrel';
        this.explode(explosive ? { ...middle, y: box.minY + 0.5 } : middle, explosive ? BARREL_WEAPON : CRUMBLE, thing.owner, tick, fighters, outcome);
        this.spill(thing.piece, { ...middle, y: box.minY }, tick);
      }
      if (thing.backAt === 0 || tick < thing.backAt) return;
      const crowded = fighters.some(({ body }) => body && gapTo(box, { ...body, y: box.minY }) < ROOM && Math.abs(body.y - box.minY) < PLAYER.height);
      if (crowded) return;
      Object.assign(thing, { health: healthOf(thing.piece), backAt: 0, owner: -1 });
      this.knocks.delete(i);
      this.refresh();
    });
  }

  private refresh(): void {
    this.field.setBroken(this.breakables.flatMap(({ backAt }, i) => (backAt > 0 ? [i] : [])));
  }

  /** O mundo como os convidados recebem. */
  pack(): { flying: Placed[]; blasts: Placed[]; broken: number[]; knocks: Knock[]; drops: Placed[] } {
    return {
      flying: this.flying.map((thing) => placed(thing.id, thing.weapon, thing)),
      blasts: this.blasts.map((one) => placed(one.id, one.weapon, one)),
      broken: [...this.field.brokenList],
      knocks: [...this.knocks.values()],
      drops: this.drops.pack(),
    };
  }
}
