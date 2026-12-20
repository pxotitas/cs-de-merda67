import { describe, expect, it } from 'vitest';
import { BOMB_STATE } from '../src/combat/bomb';
import { MAPS } from '../src/map';
import { FLAG_STATE, readFlags } from '../src/combat/flags';
import { basesOf, sitesOf } from '../src/map/sites';
import { vila } from '../src/map/vila';
import { createWorld } from '../src/map/world';
import { HostSession } from '../src/session/hostSession';
import { LADDER } from '../src/session/ladder';
import { DEFAULT_RULES, MODES, PHASE, type MatchMode } from '../src/session/match';
import type { SessionHooks } from '../src/session/session';
import { findFloor, isFree } from '../src/sim/collision';
import { BOMB, PLAYER, TICK, TICK_RATE } from '../src/sim/config';
import { IDLE_INPUT, type PlayerInput } from '../src/sim/types';
import { weaponIndex } from '../src/sim/weapons';

const nothing = () => {};
const hooks: SessionHooks = { onRespawn: nothing, onStep: nothing, onShot: nothing, onHurt: nothing, onHit: nothing, onKill: nothing, onBlast: nothing };

/** Sala com o host no azul e um vermelho, os dois controlados pelo teste. */
function room(mode: MatchMode) {
  const keys: Record<'blue' | 'red', Partial<PlayerInput>> = { blue: {}, red: {} };
  const host = new HostSession(vila, 1, { name: 'azul', character: 0 }, { read: () => ({ pitch: 0, input: { ...IDLE_INPUT, ...keys.blue } }) }, hooks, undefined, false, { ...DEFAULT_RULES, mode, rounds: 3 });
  host.enter();
  host.addDummy('vermelho', 'red', 0, () => ({ pitch: 0, input: { ...IDLE_INPUT, ...keys.red } }));
  const seats = host['seats'];
  const [blue, red] = [seats.get(0)!, seats.get(1)!];
  const run = (seconds: number) => {
    for (let i = 0; i < seconds * TICK_RATE; i++) host.advance(TICK);
  };
  const kill = (victim: typeof blue, killer: typeof blue, weapon: number) => {
    victim.combat.health = 0;
    host['settle']({ hits: [], kills: [{ killer: killer.member.id, victim: victim.member.id, weapon, head: false }] });
  };
  const put = (seat: typeof blue, { x, y, z }: { x: number; y: number; z: number }) => Object.assign(seat.state!, { x, y, z, vx: 0, vy: 0, vz: 0 });
  return { host, blue, red, keys, run, kill, put };
}

describe('casual', () => {
  const [site] = sitesOf(vila, 'red');

  it('o vermelho planta, estoura e leva o round', () => {
    const { host, red, keys, run, put } = room('casual');
    run(0.1);
    expect(host['objective']!.viewFor('red', 1)![4]).toBe(red.member.id);
    put(red, site);
    keys.red.use = true;
    run(BOMB.plantTicks / TICK_RATE - 0.5);
    expect(host.bomb![0]).toBe(BOMB_STATE.carried);
    run(1);
    expect(host.bomb!.slice(0, 4)).toEqual([BOMB_STATE.armed, site.x, site.y, site.z]);
    run(BOMB.fuseTicks / TICK_RATE + 1);
    expect(host.match!.slice(0, 2)).toEqual([PHASE.pause, 2]);
    expect(host.match![6]).toBe(1);
    expect(red.combat.health).toBe(0);
  });

  it('o azul desarma parado do lado, e andar zera o trabalho', () => {
    const { host, blue, red, keys, run, put } = room('casual');
    run(0.1);
    put(red, site);
    keys.red.use = true;
    run(BOMB.plantTicks / TICK_RATE + 0.2);
    put(blue, site);
    keys.blue = { use: true };
    run(BOMB.defuseTicks / TICK_RATE - 1);
    keys.blue = { use: false };
    run(0.1);
    keys.blue = { use: true };
    run(2);
    expect(host.bomb![0]).toBe(BOMB_STATE.armed);
    run(BOMB.defuseTicks / TICK_RATE);
    expect(host.bomb![0]).toBe(BOMB_STATE.defused);
    expect(host.match![5]).toBe(1);
  });

  it('quem defende não recebe onde a bombona está antes de plantarem', () => {
    const { host, run } = room('casual');
    run(0.1);
    expect(host.bomb).toEqual([BOMB_STATE.carried, 0, 0, 0, -1, 1, 0, -1, 0]);
  });

  it('quem carrega morre: ela cai, e sem ninguém pra plantar o azul leva', () => {
    const { host, blue, red, run, kill } = room('casual');
    run(0.1);
    kill(red, blue, weaponIndex('cabuloso'));
    run(0.1);
    expect(host['objective']!.viewFor('red', 1)![0]).toBe(BOMB_STATE.loose);
    expect(host.match![5]).toBe(1);
  });

  it('na metade da partida os papéis trocam', () => {
    const { host, blue, red, run, kill } = room('casual');
    for (let i = 0; i < 2; i++) {
      run(0.1);
      expect(host.bomb![5]).toBe(1);
      kill(i === 0 ? red : blue, i === 0 ? blue : red, weaponIndex('cabuloso'));
      run(7);
    }
    expect(host.bomb![5]).toBe(0);
  });

  it('trocar de time no meio do round não ressuscita', () => {
    const { host, blue, run } = room('casual');
    host.addDummy('outro', 'blue', 0, () => ({ pitch: 0, input: IDLE_INPUT }));
    host.addDummy('mais um', 'red', 0, () => ({ pitch: 0, input: IDLE_INPUT }));
    run(20);
    host.switchTeam(0);
    expect(blue.combat.health).toBe(0);
    run(5);
    expect(blue.combat.health).toBe(0);
  });
});

describe('rouba-bandeira', () => {
  const bases = basesOf(vila);
  const states = (view: number[] | null) => readFlags(view!).map(({ state }) => state);

  it('pega a do outro, traz pra casa e marca; três fecham o round', () => {
    const { host, blue, run, put } = room('rouba-bandeira');
    for (let i = 1; i <= 3; i++) {
      put(blue, bases.red);
      run(0.1);
      expect(states(host.flags)).toEqual([FLAG_STATE.home, FLAG_STATE.carried]);
      put(blue, bases.blue);
      run(0.1);
      expect(states(host.flags)).toEqual([FLAG_STATE.home, FLAG_STATE.home]);
      expect(host.match![7]).toBe(i);
    }
    expect(host.match!.slice(0, 2)).toEqual([PHASE.pause, 3]);
    expect(host.match![5]).toBe(1);
  });

  it('não marca com a própria bandeira fora de casa', () => {
    const { host, blue, red, run, put } = room('rouba-bandeira');
    put(blue, bases.red);
    put(red, bases.blue);
    run(0.1);
    put(blue, bases.blue);
    put(red, { x: 0, y: 0, z: 10 });
    run(0.1);
    expect(host.match![7]).toBe(0);
  });

  it('quem carrega morre: ela cai, e o dono encosta pra devolver', () => {
    const { host, blue, red, run, put, kill } = room('rouba-bandeira');
    put(blue, bases.red);
    run(0.1);
    put(blue, { x: 0, y: 0, z: 10 });
    run(0.1);
    kill(blue, red, weaponIndex('cabuloso'));
    run(0.1);
    expect(states(host.flags)).toEqual([FLAG_STATE.home, FLAG_STATE.loose]);
    put(red, { x: 0, y: 0, z: 10 });
    run(0.1);
    expect(states(host.flags)).toEqual([FLAG_STATE.home, FLAG_STATE.home]);
    expect(host.match!.slice(7, 9)).toEqual([0, 0]);
  });
});

describe('escadinha', () => {
  it('cada morte com a arma do degrau dá a próxima, e a última fecha o round', () => {
    const { host, blue, red, run, kill } = room('escadinha');
    run(0.1);
    expect(blue.combat.loadout[0]).toBe(LADDER[0]);
    kill(red, blue, weaponIndex('abacate'));
    expect(blue.combat.loadout[0]).toBe(LADDER[0]);
    LADDER.forEach((weapon, i) => {
      kill(red, blue, weapon);
      if (i + 1 < LADDER.length) expect(blue.combat.loadout[0]).toBe(LADDER[i + 1]);
    });
    run(0.1);
    expect(host.match!.slice(0, 2)).toEqual([PHASE.pause, MODES.indexOf('escadinha')]);
    expect(host.match![5]).toBe(1);
  });

  it('só dá pra trocar entre a arma do degrau e a faca', () => {
    const { blue, keys, run } = room('escadinha');
    run(1);
    const slots = [2, 4, 5, 3, 1].map((slot) => {
      keys.blue = { slot };
      run(0.05);
      return blue.combat.slot;
    });
    expect(slots).toEqual([0, 0, 0, 2, 0]);
  });
});

it.each(MAPS.map((map) => [map.name, map] as const))('%s: a base da bandeira é livre e no chão', (_, map) => {
  const { solid } = createWorld(map);
  for (const { x, y, z } of Object.values(basesOf(map))) {
    expect(isFree(solid, x, y + 0.02, z, 2.4)).toBe(true);
    expect(Math.abs(findFloor(solid, x, z, y + 0.3, -1)! - y)).toBeLessThan(0.1);
  }
});

describe.each(MAPS.map((map) => [map.name, map] as const))('lugares de plantar: %s', (_, map) => {
  const { solid } = createWorld(map);

  it('um longe do outro, com nome próprio', () => {
    const [a, b] = sitesOf(map, 'red');
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(23);
    expect(a.name).not.toBe(b.name);
  });

  it.each(['red', 'blue'] as const)('livres e no chão quando o %s ataca', (attackers) => {
    for (const { name, x, y, z } of sitesOf(map, attackers)) {
      for (const [dx, dz] of [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) {
        expect(isFree(solid, x + dx, y + 0.02, z + dz, PLAYER.height), `${name} ${dx} ${dz}`).toBe(true);
        expect(Math.abs(findFloor(solid, x + dx, z + dz, y + 0.3, -1)! - y), `${name} ${dx} ${dz}`).toBeLessThan(0.1);
      }
    }
  });
});
