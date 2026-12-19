import { collidersOf } from '../pieces';
import type { Collider, World } from '../sim/types';
import { breakablesOf } from './breaks';
import { shellsOf, type MapShells } from './skin';
import type { GameMap } from './types';

/** Tira do mundo o que quebrou e devolve quando volta. */
export class BreakableField {
  /** As caixas de cada peça, na ordem de breakablesOf. */
  readonly bodies: readonly (readonly Collider[])[];
  private readonly fixed: readonly Collider[];
  readonly shells: MapShells;
  private broken: readonly number[] = [];

  constructor(map: GameMap, private readonly world: World) {
    this.shells = shellsOf(map);
    const sizes = breakablesOf(map).map((piece) => collidersOf(piece).length);
    let next = world.solid.length - sizes.reduce((sum, size) => sum + size, 0);
    this.fixed = world.solid.slice(0, next);
    this.bodies = sizes.map((size) => world.solid.slice(next, (next += size)));
  }

  setBroken(broken: readonly number[]): void {
    if (broken.join() === this.broken.join()) return;
    this.broken = broken;
    for (const spot of this.world.spots ?? []) spot.gone = spot.piece >= 0 && broken.includes(spot.piece);
    const whole = (_: unknown, i: number) => !broken.includes(i);
    this.world.solid = [...this.fixed, ...this.bodies.filter(whole).flat()];
    if (this.world.looks) this.world.looks = { ...this.world.looks, shells: [this.shells.fixed, ...this.shells.breakables.filter(whole)] };
  }

  get brokenList(): readonly number[] {
    return this.broken;
  }
}
