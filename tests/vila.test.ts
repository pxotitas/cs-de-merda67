import { describe, expect, it } from 'vitest';
import { vila } from '../src/map/vila';
import { createWorld } from '../src/map/world';
import { findFloor, isFree, moveHorizontal } from '../src/sim/collision';
import { PLAYER } from '../src/sim/config';

const world = createWorld(vila);
const STEP = 0.5;
const key = (x: number, y: number, z: number) =>
  `${Math.round(x / STEP)},${Math.round(y / STEP)},${Math.round(z / STEP)}`;

/** Anda por tudo que dá pra alcançar sem pular, saindo de um ponto. */
function explore(x: number, z: number) {
  const start = { x, y: 0, z };
  const seen = new Map([[key(x, 0, z), start]]);
  const queue = [start];
  while (queue.length > 0) {
    const from = queue.pop()!;
    for (const [axis, sign] of [['x', 1], ['x', -1], ['z', 1], ['z', -1]] as const) {
      const body = { ...from };
      let free = true;
      for (let i = 0; i < 5 && free; i++) {
        free = moveHorizontal(world, body, axis, (sign * STEP) / 5, PLAYER.height, true);
        body.y = findFloor(world, body.x, body.z, body.y, -1) ?? body.y;
      }
      if (!free) continue;
      const id = key(body.x, body.y, body.z);
      if (seen.has(id)) continue;
      seen.set(id, body);
      queue.push(body);
    }
  }
  return seen;
}

describe('mapa vila', () => {
  const reached = explore(vila.spawns[0].x, vila.spawns[0].z);

  it('tem spawns livres e em número igual pros dois times', () => {
    const count = (team: string) => vila.spawns.filter((s) => s.team === team).length;
    expect(count('blue')).toBe(count('red'));
    for (const s of vila.spawns) expect(isFree(world, s.x, s.y, s.z, PLAYER.height)).toBe(true);
  });

  it('liga todos os spawns a pé', () => {
    for (const s of vila.spawns) expect(reached.has(key(s.x, 0, s.z))).toBe(true);
  });

  it('deixa chegar na casa e no terraço dos dois lados', () => {
    for (const side of [1, -1]) {
      expect(reached.has(key(11.5 * side, 0, 11.5 * side))).toBe(true);
      expect(reached.has(key(-14 * side, 2.05, 10 * side))).toBe(true);
    }
  });

  it('não deixa ninguém fugir do mapa', () => {
    const [x, z] = vila.halfSize;
    for (const p of reached.values()) {
      expect(Math.abs(p.x)).toBeLessThan(x);
      expect(Math.abs(p.z)).toBeLessThan(z);
    }
  });
});
