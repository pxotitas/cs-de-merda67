import type { Collider, World } from '../sim/types';
import type { GameMap } from './types';
import { breakablesOf } from './world';

/** Tira do mundo os caixotes, vidros e barris quebrados e devolve quando eles voltam. */
export class BreakableField {
  readonly boxes: readonly Collider[];
  private readonly fixed: readonly Collider[];
  private broken: readonly number[] = [];

  constructor(map: GameMap, private readonly world: World) {
    const start = world.solid.length - breakablesOf(map).length;
    this.fixed = world.solid.slice(0, start);
    this.boxes = world.solid.slice(start);
  }

  setBroken(broken: readonly number[]): void {
    if (broken.join() === this.broken.join()) return;
    this.broken = broken;
    this.world.solid = [...this.fixed, ...this.boxes.filter((_, i) => !broken.includes(i))];
  }

  get brokenList(): readonly number[] {
    return this.broken;
  }
}
