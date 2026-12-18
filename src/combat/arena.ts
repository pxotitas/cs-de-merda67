import { BarrelField } from '../map/barrelField';
import type { GameMap } from '../map/types';
import { barrelsOf } from '../map/world';
import { damageOf, type Shot } from '../sim/combat';
import { BARREL, BLAST, PLAYER, TICK, TICK_RATE } from '../sim/config';
import { traceWorld } from '../sim/hitscan';
import { heightOf } from '../sim/player';
import type { World } from '../sim/types';
import { WEAPONS, weaponIndex } from '../sim/weapons';
import { blast, type Point } from './blast';
import { DROPS, Drops } from './drops';
import type { ShotEnd } from './events';
import type { Fighter, Referee, Verdict } from './referee';
import { traceShot, type Target } from './trace';

type Outcome = Pick<Verdict, 'hits' | 'kills'>;
type Placed = [id: number, kind: number, x: number, y: number, z: number];

interface Flying extends Point {
  id: number;
  weapon: number;
  owner: number;
  power: number;
  vx: number;
  vy: number;
  vz: number;
  endsAt: number;
}

interface Blast extends Point {
  id: number;
  weapon: number;
  until: number;
}

const BARREL_WEAPON = weaponIndex('barril');
/** Por quantos ticks cada explosão continua nos snapshots. */
const REPEAT = 24;
const MAX_FLYING = 60;
/** Distância em que o projétil nasce da mira, pra não sair de dentro do olho. */
const MUZZLE = 0.35;
const BODY_DAMP = 0.15;
const GROUND_DAMP = 0.72;
const PROBE = 0.14;

const round = (n: number) => Math.round(n * 100) / 100;
const placed = (id: number, kind: number, { x, y, z }: Point): Placed => [id, kind, round(x), round(y), round(z)];

/** Tudo que se mexe no mapa além dos jogadores: foguete, granada, barril e o que cai deles. Só o host usa. */
export class Arena {
  onBlast: (weapon: number, at: Point) => void = () => {};
  private readonly field: BarrelField;
  private readonly drops = new Drops();
  private readonly barrels: { health: number; burstAt: number; backAt: number; owner: number }[];
  private flying: Flying[] = [];
  private blasts: Blast[] = [];
  private nextId = 1;

  constructor(private readonly map: GameMap, private readonly world: World, private readonly referee: Referee) {
    this.field = new BarrelField(map, world);
    this.barrels = barrelsOf(map).map(() => ({ health: BARREL.health, burstAt: 0, backAt: 0, owner: -1 }));
  }

  launch(owner: Fighter, { weapon, rays: [ray], power }: Shot, tick: number): void {
    const spec = WEAPONS[weapon].projectile!;
    const speed = spec.speed * power;
    const free = Math.min(MUZZLE, traceWorld(this.world, ray, MUZZLE + 0.1) - 0.1);
    const carried = spec.gravity > 0 && owner.body ? 0.4 : 0;
    this.flying.push({
      id: this.nextId++,
      weapon,
      owner: owner.id,
      power,
      x: ray.x + ray.dx * free,
      y: ray.y + ray.dy * free,
      z: ray.z + ray.dz * free,
      vx: ray.dx * speed + (owner.body?.vx ?? 0) * carried,
      vy: ray.dy * speed,
      vz: ray.dz * speed + (owner.body?.vz ?? 0) * carried,
      endsAt: tick + Math.round(spec.fuse * TICK_RATE),
    });
    if (this.flying.length > MAX_FLYING) this.flying.shift();
  }

  /** Bala que parou num barril machuca ele. */
  strike(shooter: number, { weapon, heavy, rays }: Shot, ends: readonly ShotEnd[], tick: number): void {
    const damage = damageOf({ weapon, heavy }, 'chest', 0);
    ends.forEach((end, i) => {
      if (end.surface !== 'wall') return;
      const { dx, dy, dz } = rays[i];
      this.damageAt({ x: end.x + dx * 0.05, y: end.y + dy * 0.05, z: end.z + dz * 0.05 }, 0, damage, shooter, tick);
    });
  }

  private damageAt(at: Point, reach: number, damage: number, owner: number, tick: number): void {
    this.field.boxes.forEach((box, i) => {
      const barrel = this.barrels[i];
      if (barrel.health <= 0) return;
      const gap = Math.hypot(
        Math.max(box.minX - at.x, 0, at.x - box.maxX),
        Math.max(box.minY - at.y, 0, at.y - box.maxY),
        Math.max(box.minZ - at.z, 0, at.z - box.maxZ),
      );
      if (gap > reach) return;
      barrel.health -= damage;
      if (barrel.health > 0) return;
      barrel.owner = owner;
      barrel.burstAt = tick + (reach > 0 ? BARREL.chain : 0);
    });
  }

  step(tick: number, fighters: readonly Fighter[]): Outcome {
    const outcome: Outcome = { hits: [], kills: [] };
    this.flying = this.flying.filter((thing) => this.fly(thing, tick, fighters, outcome));
    this.stepBarrels(tick, fighters, outcome);
    this.drops.step(tick, fighters);
    this.blasts = this.blasts.filter(({ until }) => tick < until);
    return outcome;
  }

  /** Devolve false quando o projétil acabou. */
  private fly(thing: Flying, tick: number, fighters: readonly Fighter[], outcome: Outcome): boolean {
    const spec = WEAPONS[thing.weapon].projectile!;
    if (thing.y < this.map.voidY) return false;
    if (tick >= thing.endsAt) return this.burst(thing, tick, fighters, outcome);
    thing.vy -= spec.gravity * TICK;
    const speed = Math.hypot(thing.vx, thing.vy, thing.vz);
    if (speed < 1e-3) return true;
    const ray = { x: thing.x, y: thing.y, z: thing.z, dx: thing.vx / speed, dy: thing.vy / speed, dz: thing.vz / speed };
    const owner = fighters.find(({ id }) => id === thing.owner);
    const targets = fighters.flatMap(({ id, team, body, combat }): Target[] =>
      body && combat.health > 0 && id !== thing.owner && team !== owner?.team ? [{ id, x: body.x, y: body.y, z: body.z, height: heightOf(body) }] : [],
    );
    const { distance, hit, end } = traceShot(this.world, ray, speed * TICK, targets);
    const travelled = end.surface === 'air' ? speed * TICK : Math.max(0, distance - 0.03);
    thing.x += ray.dx * travelled;
    thing.y += ray.dy * travelled;
    thing.z += ray.dz * travelled;
    if (end.surface === 'air') return true;
    if (spec.bounce > 0) {
      this.bounce(thing, spec.bounce, hit !== null);
      return true;
    }
    if (spec.effect === 'arrow' && hit) {
      const victim = fighters.find(({ id }) => id === hit.id)!;
      const scale = hit.part === 'head' ? BLAST.headArrow : hit.part === 'legs' ? 0.75 : 1;
      this.referee.hurt(outcome, thing.owner, victim, WEAPONS[thing.weapon].damage * thing.power * scale, thing.weapon, hit.part === 'head', tick);
    }
    return this.burst(thing, tick, fighters, outcome);
  }

  /** Quica no eixo que bateu e perde força nos outros. */
  private bounce(thing: Flying, keep: number, onBody: boolean): void {
    if (onBody) {
      thing.vx *= -BODY_DAMP;
      thing.vz *= -BODY_DAMP;
      return;
    }
    const still = { x: thing.x, y: thing.y, z: thing.z, dx: 0, dy: 0, dz: 0 };
    let turned = false;
    for (const [velocity, way] of [['vx', 'dx'], ['vy', 'dy'], ['vz', 'dz']] as const) {
      const sign = Math.sign(thing[velocity]);
      if (sign === 0 || traceWorld(this.world, { ...still, [way]: sign }, PROBE) >= PROBE) {
        thing[velocity] *= GROUND_DAMP;
        continue;
      }
      thing[velocity] *= -keep;
      turned = true;
    }
    // Quina ou rampa: volta por onde veio.
    if (!turned) {
      thing.vx *= -keep;
      thing.vy = Math.abs(thing.vy) * keep;
      thing.vz *= -keep;
    }
  }

  private burst(thing: Flying, tick: number, fighters: readonly Fighter[], outcome: Outcome): false {
    this.explode(thing, thing.weapon, thing.owner, tick, fighters, outcome);
    return false;
  }

  private explode(at: Point, weapon: number, owner: number, tick: number, fighters: readonly Fighter[], outcome: Outcome): void {
    const { damage, projectile } = WEAPONS[weapon];
    this.blasts.push({ id: this.nextId++, weapon, x: at.x, y: at.y, z: at.z, until: tick + REPEAT });
    this.onBlast(weapon, { x: at.x, y: at.y, z: at.z });
    if (projectile!.effect === 'arrow') {
      this.damageAt(at, 0.12, damage, owner, tick);
      return;
    }
    if (projectile!.push === 0) return;
    // Mola não é de time nenhum: joga todo mundo.
    const source = fighters.find(({ id }) => id === owner);
    for (const hit of blast(this.world, at, projectile!, damage, source, fighters)) {
      this.referee.hurt(outcome, owner, hit.fighter, hit.damage, weapon, false, tick);
    }
    if (damage > 0) this.damageAt(at, projectile!.radius * 0.8, damage, owner, tick);
  }

  private stepBarrels(tick: number, fighters: readonly Fighter[], outcome: Outcome): void {
    this.barrels.forEach((barrel, i) => {
      const box = this.field.boxes[i];
      const at = { x: (box.minX + box.maxX) / 2, y: box.minY + 0.5, z: (box.minZ + box.maxZ) / 2 };
      if (barrel.health <= 0 && barrel.burstAt > 0 && tick >= barrel.burstAt) {
        barrel.burstAt = 0;
        barrel.backAt = tick + BARREL.backTicks;
        this.refresh();
        this.explode(at, BARREL_WEAPON, barrel.owner, tick, fighters, outcome);
        if (Math.random() < BARREL.dropChance) this.drops.add(Math.floor(Math.random() * DROPS.length), at.x, box.minY, at.z, tick);
      }
      if (barrel.backAt === 0 || tick < barrel.backAt) return;
      const crowded = fighters.some(({ body }) => body && Math.hypot(body.x - at.x, body.z - at.z) < 1 && Math.abs(body.y - box.minY) < PLAYER.height);
      if (crowded) return;
      Object.assign(barrel, { health: BARREL.health, backAt: 0, owner: -1 });
      this.refresh();
    });
  }

  private refresh(): void {
    this.field.setBroken(this.barrels.flatMap(({ backAt }, i) => (backAt > 0 ? [i] : [])));
  }

  /** O mundo como os convidados recebem. */
  pack(): { flying: Placed[]; blasts: Placed[]; broken: number[]; drops: Placed[] } {
    return {
      flying: this.flying.map((thing) => placed(thing.id, thing.weapon, thing)),
      blasts: this.blasts.map((one) => placed(one.id, one.weapon, one)),
      broken: [...this.field.brokenList],
      drops: this.drops.pack(),
    };
  }
}
