import { describe, expect, it } from 'vitest';
import { Janitor, JANITOR_STATE } from '../src/combat/janitor';
import { Referee, type Fighter } from '../src/combat/referee';
import { History } from '../src/combat/history';
import { backrooms } from '../src/map/backrooms';
import { createWorld } from '../src/map/world';
import { createCombat } from '../src/sim/combat';
import { TICK_RATE } from '../src/sim/config';
import { isFree } from '../src/sim/collision';
import { createPlayer } from '../src/sim/player';
import { DEFAULT_LOADOUT } from '../src/sim/weapons';

const world = createWorld(backrooms);
const referee = new Referee(world);

function haunt(x: number, z: number) {
  let seed = 7;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const janitor = new Janitor(backrooms, world, random);
  const victim: Fighter = { id: 1, team: 'blue', combat: createCombat(DEFAULT_LOADOUT), history: new History(), body: createPlayer(x, 0, z), shieldUntil: 0 };
  let tick = 0;
  const run = (seconds: number, stop: () => boolean = () => false) => {
    for (let i = 0; i < seconds * TICK_RATE && !stop(); i++) janitor.step(++tick, [victim], referee);
  };
  return { janitor, victim, run, now: () => tick };
}

describe('zelador', () => {
  it('anda o mapa sem atravessar parede', () => {
    const { janitor, victim, run, now } = haunt(0, 31);
    victim.combat.health = 0;
    const seen = new Set<string>();
    run(90, () => {
      const [x, , z] = janitor.view(now());
      expect(isFree(world.solid, x, 0.02, z, 1.5), `${x} ${z}`).toBe(true);
      seen.add(`${Math.round(x / 4)},${Math.round(z / 4)}`);
      return false;
    });
    expect(seen.size).toBeGreaterThan(15);
  });

  it('ouve tiro, acha e pega quem ficou parado', () => {
    const { janitor, victim, run, now } = haunt(0, 31);
    run(120, () => {
      janitor.hear(victim.body!, now());
      return victim.combat.health === 0;
    });
    expect(victim.combat.health).toBe(0);
  });

  it('com bala suficiente some, e volta depois', () => {
    const { janitor, run, now } = haunt(0, 31);
    const [x, , z] = janitor.view(now());
    const ray = { x, y: 1.2, z: z + 0.6, dx: 0, dy: 0, dz: -1 };
    expect(janitor.shoot(ray, 10, 100, now())).toBeNull();
    expect(janitor.shoot(ray, 10, 900, now())).not.toBeNull();
    expect(janitor.view(now())[4]).toBe(JANITOR_STATE.gone);
    run(23);
    expect(janitor.view(now())[4]).not.toBe(JANITOR_STATE.gone);
  });
});
