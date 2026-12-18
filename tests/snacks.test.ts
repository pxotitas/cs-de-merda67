import { describe, expect, it } from 'vitest';
import { COMBAT, SNACK } from '../src/sim/config';
import { SnackShelf, type Snack } from '../src/sim/snacks';

const snacks: Snack[] = [{ kind: 'coxinha', at: [0, 0.74, 0] }, { kind: 'guarana', at: [10, 0, 0] }];
const near = { x: 0.7, y: 0, z: 0 };

describe('comida', () => {
  it('cura sem passar do máximo e some', () => {
    const shelf = new SnackShelf(snacks);
    expect(shelf.eat(near, 30, 100)).toBe(30 + SNACK.heal.coxinha);
    expect(shelf.taken(100)).toBe(0b01);
    expect(shelf.eat(near, 30, 101)).toBe(30);
    expect(shelf.eat({ x: 10, y: 0, z: 0 }, 99, 101)).toBe(COMBAT.health);
    expect(shelf.taken(101)).toBe(0b11);
  });

  it('volta depois do tempo', () => {
    const shelf = new SnackShelf(snacks);
    shelf.eat(near, 30, 100);
    expect(shelf.taken(100 + SNACK.backTicks)).toBe(0);
    expect(shelf.eat(near, 30, 100 + SNACK.backTicks)).toBeGreaterThan(30);
  });

  it('não é gasta por quem está de vida cheia, morto, longe ou em outro andar', () => {
    const shelf = new SnackShelf(snacks);
    expect(shelf.eat(near, COMBAT.health, 1)).toBe(COMBAT.health);
    expect(shelf.eat(near, 0, 1)).toBe(0);
    expect(shelf.eat({ x: 3, y: 0, z: 0 }, 30, 1)).toBe(30);
    expect(shelf.eat({ ...near, y: 3.4 }, 30, 1)).toBe(30);
    expect(shelf.taken(1)).toBe(0);
  });
});
