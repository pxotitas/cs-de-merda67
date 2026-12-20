import { describe, expect, it } from 'vitest';
import { History } from '../src/combat/history';
import type { KillEvent } from '../src/combat/events';
import { NEXTBOT_STATE } from '../src/combat/nextbot';
import { Referee, type Fighter } from '../src/combat/referee';
import { Roamers } from '../src/combat/roamers';
import { MAPS } from '../src/map';
import { construcao } from '../src/map/construcao';
import { seeded } from '../src/pieces/geometry';
import type { GameMap } from '../src/map/types';
import { createWorld } from '../src/map/world';
import { ROAMER_PICTURES } from '../src/render/materials';
import { PICTURES } from '../src/render/pictureNames';
import { isFree } from '../src/sim/collision';
import { createCombat } from '../src/sim/combat';
import { TICK_RATE } from '../src/sim/config';
import { createPlayer } from '../src/sim/player';
import { DEFAULT_LOADOUT } from '../src/sim/weapons';

const SEED = 4;
const EYE = 1.5;

function release(map: GameMap) {
  const world = createWorld(map);
  const referee = new Referee(world);
  const roamers = new Roamers(map, world, seeded(SEED));
  const people: Fighter[] = [];
  const kills: KillEvent[] = [];
  let tick = 0;
  const run = (seconds: number, each: () => boolean | void = () => {}) => {
    for (let i = 0; i < seconds * TICK_RATE; i++) {
      kills.push(...roamers.step(++tick, people, referee).kills);
      if (each() === false) return;
    }
  };
  const join = (x: number, z: number, y = 0) => {
    const person: Fighter = { id: 1, team: 'blue', combat: createCombat(DEFAULT_LOADOUT), history: new History(), body: createPlayer(x, y, z), shieldUntil: 0 };
    people.push(person);
    return person;
  };
  return { world, kills, roamers, run, join, now: () => tick };
}

describe('imagens que rondam o mapa', () => {
  it('só existem no mapa que tem ronda', () => {
    for (const map of MAPS) expect(release(map).roamers.view().length, map.name).toBe(map.patrol ? ROAMER_PICTURES.length : 0);
  });

  it('passeiam pelo mapa sem entrar na parede', () => {
    const { world, roamers, run } = release(construcao);
    const visited = ROAMER_PICTURES.map(() => new Set<string>());
    run(150, () => {
      for (const [x, y, z, picture, state] of roamers.view()) {
        expect(state).toBe(NEXTBOT_STATE.strolling);
        expect(isFree(world.solid, x, y + EYE, z, 0.2), `${x}, ${z}`).toBe(true);
        visited[picture].add(`${Math.round(x / 10)},${Math.round(z / 10)}`);
      }
    });
    for (const places of visited) expect(places.size).toBeGreaterThan(8);
  });

  it('correm atrás de quem enxergam e pegam quem ficou parado', () => {
    const { kills, roamers, run, join } = release(construcao);
    const [x, , z] = roamers.view()[1];
    const victim = join(x + 4, z);
    run(1);
    expect(roamers.view().some((one) => one[4] === NEXTBOT_STATE.chasing)).toBe(true);
    run(20, () => victim.combat.health > 0);
    expect(victim.combat.health).toBe(0);
    expect(PICTURES[kills[0].picture!]).toBe(ROAMER_PICTURES[1]);
  });

  it('desistem de quem sumiu de vista', () => {
    const { roamers, run, join } = release(construcao);
    const [x, , z] = roamers.view()[1];
    const victim = join(x + 4, z);
    run(0.5);
    Object.assign(victim.body!, { x: 500, z: 500 });
    run(8);
    expect(roamers.view().every((one) => one[4] === NEXTBOT_STATE.strolling)).toBe(true);
  });

  it('caem com muito tiro e voltam depois', () => {
    const { roamers, run, now } = release(construcao);
    const [x, y, z, picture] = roamers.view()[0];
    const aim = { x, y: y + EYE, z: z + 2, dx: 0, dy: 0, dz: -1 };
    expect(roamers.shoot(aim, 1, 900, 1, now())).toBeNull();
    expect(roamers.shoot(aim, 9, 300, 1, now())).toBeNull();
    expect(roamers.shoot(aim, 9, 300, 1, now())).not.toBeNull();
    expect(roamers.view().some((one) => one[3] === picture)).toBe(false);
    run(26);
    expect(roamers.view()).toHaveLength(ROAMER_PICTURES.length);
  });
});
