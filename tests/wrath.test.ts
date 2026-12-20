import { describe, expect, it, vi } from 'vitest';
import { History } from '../src/combat/history';
import { Referee, type Fighter } from '../src/combat/referee';
import { Wrath } from '../src/combat/wrath';
import { findMap, MAPS } from '../src/map';
import { createWorld } from '../src/map/world';
import { createCombat } from '../src/sim/combat';
import { TICK, WRATH } from '../src/sim/config';
import { nightAt, skyBodyAt } from '../src/sim/daylight';
import { IDLE_INPUT } from '../src/sim/types';
import { HostSession } from '../src/session/hostSession';
import type { SessionHooks } from '../src/session/session';
import type { Ray } from '../src/sim/hitscan';
import { DEFAULT_LOADOUT, weaponIndex } from '../src/sim/weapons';

const DAY = 60_000;
const NIGHT = 360_000;
const RIFLE = weaponIndex('cabuloso');

function setup(time: number) {
  const map = { ...findMap('cidade'), pieces: [] };
  const wrath = new Wrath(map, new Referee(createWorld(map)), () => time);
  const fighter: Fighter = { id: 3, team: 'blue', combat: createCombat(DEFAULT_LOADOUT), history: new History(), shieldUntil: Infinity };
  return { wrath, fighter };
}

const toward = (body: number, time: number): Ray => {
  const { x: dx, y: dy, z: dz } = skyBodyAt(body, nightAt(time));
  return { x: 0, y: 1.6, z: 0, dx, dy, dz };
};

describe('atirar no céu', () => {
  it.each([['sol', 0, DAY], ['lua', 1, NIGHT]] as const)('%s revida e mata quem atirou, mesmo protegido', (_, body, time) => {
    const { wrath, fighter } = setup(time);
    wrath.provoke(3, RIFLE, [toward(body, time)], 0);
    expect(wrath.view).toEqual([1, body, 3, 0]);
    expect(wrath.step(WRATH.charge - 1, [fighter]).kills).toEqual([]);
    const { kills } = wrath.step(WRATH.charge, [fighter]);
    expect(kills).toEqual([{ killer: 3, victim: 3, weapon: weaponIndex('ceu'), head: false }]);
    expect(fighter.combat.health).toBe(0);
    wrath.step(WRATH.charge + WRATH.fade, [fighter]);
    expect(wrath.view).toBeNull();
  });

  it('errar, usar faca ou mirar em quem está escondido não conta', () => {
    const { wrath } = setup(DAY);
    wrath.provoke(3, RIFLE, [{ x: 0, y: 1.6, z: 0, dx: -0.7, dy: 0.7, dz: 0 }], 0);
    wrath.provoke(3, weaponIndex('peixeira'), [toward(0, DAY)], 0);
    wrath.provoke(3, RIFLE, [toward(1, DAY)], 0);
    expect(wrath.view).toBeNull();
  });

  it('telhado protege', () => {
    const map = { ...findMap('cidade'), pieces: [{ kind: 'block', at: [0, 4, 0], size: [20, 0.3, 20], material: 'stone' } as const] };
    const wrath = new Wrath(map, new Referee(createWorld(map)), () => DAY);
    wrath.provoke(3, RIFLE, [toward(0, DAY)], 0);
    expect(wrath.view).toBeNull();
  });
});

it('só o gm_construção tem quadro e céu que revidam', () => {
  expect(MAPS.filter(({ haunted }) => haunted).map(({ id }) => id)).toEqual(['construcao']);
});

it.each([['construcao', true], ['vila', false]] as const)('na partida: tiro no sol em %s', (id, haunted) => {
  vi.useFakeTimers({ now: DAY });
  const at = skyBodyAt(0, nightAt(DAY));
  const local = { input: { ...IDLE_INPUT, yaw: Math.atan2(-at.x, -at.z) }, pitch: Math.asin(at.y) };
  const quiet: SessionHooks = { onRespawn() {}, onStep() {}, onBlast() {}, onHurt() {}, onHit() {}, onKill() {}, onShot() {} };
  const session = new HostSession({ ...findMap(id), pieces: [] }, 1, { name: 'eu', character: 0 }, { read: () => local }, quiet, undefined, true);
  session.enter();
  const run = (ticks: number) => {
    for (let i = 0; i < ticks; i++) session.advance(TICK + 1e-9);
  };
  run(60);
  local.input.fire = true;
  run(4);
  expect(session.loose.wrath !== null).toBe(haunted);
  vi.useRealTimers();
});
