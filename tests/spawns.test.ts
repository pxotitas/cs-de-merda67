import { describe, expect, it } from 'vitest';
import { MAPS } from '../src/map';
import { hideoutsOf } from '../src/map/hideouts';
import { vila } from '../src/map/vila';
import { createWorld } from '../src/map/world';
import { pickRespawn, type Scene } from '../src/session/spawns';
import { findFloor, isFree } from '../src/sim/collision';
import { PLAYER } from '../src/sim/config';
import { traceWorld } from '../src/sim/hitscan';
import { createPlayer } from '../src/sim/player';

const world = createWorld(vila);
const scene = (part: Partial<Scene> = {}): Scene => ({ world, enemies: [], friends: [], recent: [], wholeMap: true, random: () => 0, ...part });
const gap = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

describe('renascer', () => {
  it.each(MAPS.map((map) => [map.name, map] as const))('%s: tem cantos livres, com chão, dos dois lados', (_, map) => {
    const { solid } = createWorld(map);
    const spots = hideoutsOf(map);
    expect(spots.length).toBeGreaterThanOrEqual(12);
    for (const { x, y, z } of spots) {
      const name = `${x} ${y} ${z}`;
      expect(isFree(solid, x, y, z, PLAYER.height), name).toBe(true);
      expect(findFloor(solid, x, z, y, y - 0.5), name).not.toBeNull();
    }
  });

  it('nunca na cara de um inimigo', () => {
    for (const { x, y, z } of hideoutsOf(vila)) {
      const enemy = createPlayer(x, y, z);
      const spawn = pickRespawn(vila, 'blue', scene({ enemies: [enemy] }));
      expect(gap(spawn, enemy)).toBeGreaterThan(12);
      const length = gap(spawn, enemy);
      const ray = { x, y: y + 1.62, z, dx: (spawn.x - x) / length, dy: 0, dz: (spawn.z - z) / length };
      expect(traceWorld(world, ray, length)).toBeLessThan(length);
    }
  });

  it('não repete o lugar dos últimos', () => {
    const first = pickRespawn(vila, 'blue', scene());
    expect(gap(pickRespawn(vila, 'blue', scene({ recent: [first] })), first)).toBeGreaterThan(1);
  });

  it('com bandeira, volta na própria metade', () => {
    for (let i = 0; i < 4; i++) expect(pickRespawn(vila, 'red', scene({ wholeMap: false, random: () => i / 4 })).z).toBeLessThan(0);
  });
});
