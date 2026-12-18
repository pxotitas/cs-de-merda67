import type { GameMap } from '../map/types';
import { findFloor, isFree, moveHorizontal } from '../sim/collision';
import { PETS, TICK } from '../sim/config';
import { tracePlayer, type Ray } from '../sim/hitscan';
import type { World } from '../sim/types';
import type { Point } from './blast';
import { NOBODY, type Handler } from './bomb';

/** A posição na lista é o número que viaja pela rede. O desenho de cada um está em src/render/fish.ts. */
export const FISH = ['palhaço', 'baiacu', 'tubarão', 'espada', 'sardinha', 'lua', 'abissal', 'beta', 'cirurgião', 'piranha'] as const;
/** id, tipo, x, y, z, yaw. */
export type PackedPet = [id: number, kind: number, x: number, y: number, z: number, yaw: number];
export const PET_LENGTH = 6;

interface Pet extends Point {
  id: number;
  kind: number;
  yaw: number;
  /** Quem ele segue. */
  friend: number;
  /** Velocidade de agora, e até quando continua assim. */
  speed: number;
  until: number;
  /** Tick em que volta, se levou tiro. */
  backAt: number;
}

const FULL_TURN = Math.PI * 2;
const round = (n: number) => Math.round(n * 100) / 100;
const yawTo = (from: Point, to: Point) => Math.atan2(from.x - to.x, from.z - to.z);

/** Peixes de tênis passeando pelo mapa. Não valem ponto: fogem de tiro, seguem quem chama e estouram. Só o host usa. */
export class Pets {
  private readonly list: Pet[];
  private nextId = 1;
  private readonly using = new Set<number>();

  constructor(private readonly map: GameMap, private readonly world: World) {
    this.list = Array.from({ length: PETS.count }, () => this.hatch());
  }

  private hatch(): Pet {
    const kind = Math.floor(Math.random() * FISH.length);
    return { id: this.nextId++, kind, ...this.pickSpot(), yaw: Math.random() * FULL_TURN, friend: NOBODY, speed: 0, until: 0, backAt: 0 };
  }

  /** Perto de um spawn ou de uma comida sempre tem chão que dá pra andar. */
  private pickSpot(): Point {
    const places: Point[] = [...this.map.spawns, ...this.map.snacks.map(({ at: [x, y, z] }) => ({ x, y, z }))];
    for (let i = 0; i < PETS.tries; i++) {
      const near = places[Math.floor(Math.random() * places.length)];
      const x = near.x + (Math.random() - 0.5) * PETS.spread;
      const z = near.z + (Math.random() - 0.5) * PETS.spread;
      const y = findFloor(this.world.solid, x, z, near.y + 0.5, near.y - 1);
      if (y !== null && this.inside(x, z) && isFree(this.world.solid, x, y, z, PETS.height)) return { x, y, z };
    }
    const { x, y, z } = this.map.spawns[0];
    return { x, y, z };
  }

  private inside(x: number, z: number): boolean {
    return Math.abs(x) < this.map.halfSize[0] - 1 && Math.abs(z) < this.map.halfSize[1] - 1;
  }

  step(tick: number, players: readonly Handler[]): void {
    this.hearCalls(players);
    this.list.forEach((pet, i) => {
      if (pet.backAt > 0) {
        if (tick >= pet.backAt) this.list[i] = this.hatch();
        return;
      }
      this.decide(pet, tick, players);
      this.walk(pet);
    });
  }

  /** Apertar a tecla de usar perto de um peixe chama ele, e de novo dispensa. */
  private hearCalls(players: readonly Handler[]): void {
    for (const { id, using, alive, body } of players) {
      const pressed = using && !this.using.has(id);
      if (using) this.using.add(id);
      else this.using.delete(id);
      if (!pressed || !alive) continue;
      const gap = (pet: Pet) => Math.hypot(pet.x - body.x, pet.y - body.y, pet.z - body.z);
      const [nearest] = this.list.filter((pet) => pet.backAt === 0 && gap(pet) < PETS.callReach).sort((a, b) => gap(a) - gap(b));
      if (nearest) nearest.friend = nearest.friend === id ? NOBODY : id;
    }
  }

  private decide(pet: Pet, tick: number, players: readonly Handler[]): void {
    const friend = players.find(({ id, alive }) => id === pet.friend && alive);
    if (!friend) pet.friend = NOBODY;
    if (friend) {
      const gap = Math.hypot(friend.body.x - pet.x, friend.body.z - pet.z);
      if (gap > PETS.leash) pet.friend = NOBODY;
      pet.yaw = yawTo(pet, friend.body);
      pet.speed = gap > PETS.heel ? Math.min(PETS.chaseSpeed, (gap - PETS.heel) * 4) : 0;
      return;
    }
    if (tick < pet.until) return;
    const resting = Math.random() < PETS.restChance;
    pet.speed = resting ? 0 : PETS.walkSpeed;
    pet.yaw += (Math.random() - 0.5) * Math.PI;
    pet.until = tick + PETS.moodTicks * (0.5 + Math.random());
  }

  private walk(pet: Pet): void {
    const reach = 2;
    const near = this.world.solid.filter((c) => c.minX < pet.x + reach && c.maxX > pet.x - reach && c.minZ < pet.z + reach && c.maxZ > pet.z - reach);
    const before = { x: pet.x, y: pet.y, z: pet.z };
    let free = true;
    if (pet.speed > 0) {
      free = moveHorizontal(near, pet, 'x', -Math.sin(pet.yaw) * pet.speed * TICK, PETS.height, true) && free;
      free = moveHorizontal(near, pet, 'z', -Math.cos(pet.yaw) * pet.speed * TICK, PETS.height, true) && free;
    }
    const drop = pet.friend === NOBODY ? PETS.drop : PETS.brave;
    const floor = findFloor(near, pet.x, pet.z, pet.y + 0.05, pet.y - drop);
    if (floor === null || !this.inside(pet.x, pet.z)) {
      Object.assign(pet, before);
      free = false;
    } else pet.y = Math.max(floor, pet.y - PETS.fallSpeed * TICK);
    if (!free && pet.friend === NOBODY) pet.yaw += Math.PI * (0.5 + Math.random());
  }

  /** Tiro por perto: sai correndo pro lado contrário. */
  scare(from: Point, tick: number): void {
    for (const pet of this.list) {
      if (pet.friend !== NOBODY || Math.hypot(pet.x - from.x, pet.z - from.z) > PETS.hearing) continue;
      Object.assign(pet, { yaw: yawTo(pet, from) + Math.PI, speed: PETS.fleeSpeed, until: tick + PETS.fleeTicks });
    }
  }

  /** Quem está no caminho do tiro antes de limit estoura. Devolve onde. */
  shoot(ray: Ray, limit: number, tick: number): Point[] {
    return this.pop((pet) => {
      const found = tracePlayer(ray, pet, PETS.height);
      return found !== null && found.distance < limit;
    }, tick);
  }

  blast(at: Point, radius: number, tick: number): Point[] {
    return this.pop((pet) => Math.hypot(pet.x - at.x, pet.y - at.y, pet.z - at.z) < radius, tick);
  }

  private pop(hit: (pet: Pet) => boolean, tick: number): Point[] {
    return this.list.filter((pet) => pet.backAt === 0 && hit(pet)).map((pet) => {
      pet.backAt = tick + PETS.backTicks;
      return { x: pet.x, y: pet.y + PETS.height / 2, z: pet.z };
    });
  }

  pack(): PackedPet[] {
    return this.list.filter(({ backAt }) => backAt === 0).map(({ id, kind, x, y, z, yaw }) => [id, kind, round(x), round(y), round(z), round(yaw % FULL_TURN)]);
  }
}
