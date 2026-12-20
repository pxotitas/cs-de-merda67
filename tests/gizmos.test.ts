import { describe, expect, it } from 'vitest';
import { Arena } from '../src/combat/arena';
import { History } from '../src/combat/history';
import { Referee, type Fighter } from '../src/combat/referee';
import { vila } from '../src/map/vila';
import { createWorld } from '../src/map/world';
import type { Piece } from '../src/pieces';
import { isFree } from '../src/sim/collision';
import { createCombat } from '../src/sim/combat';
import { PLAYER, TICK_RATE } from '../src/sim/config';
import { aimRay } from '../src/sim/hitscan';
import { createPlayer } from '../src/sim/player';
import { stepSoldier } from '../src/sim/soldier';
import { IDLE_INPUT, type PlayerInput, type PlayerState } from '../src/sim/types';
import { DEFAULT_LOADOUT, weaponIndex, WEAPONS, type Loadout } from '../src/sim/weapons';

const GADGET = 4;
const EYE = 1.6;

function field(pieces: Piece[] = []) {
  const map = { ...vila, pieces };
  const world = createWorld(map);
  return { world, arena: new Arena(map, world, new Referee(world)) };
}

/** Uma pessoa com a bugiganga já na mão. */
function holding(id: string) {
  const { world } = field();
  const player = createPlayer(0, 0, 0);
  const combat = createCombat(DEFAULT_LOADOUT.map((old, slot) => (slot === GADGET ? weaponIndex(id) : old)) as unknown as Loadout);
  const run = (input: Partial<PlayerInput>, seconds: number, pitch = 0) => {
    for (let i = 0; i < seconds * TICK_RATE; i++) stepSoldier(player, combat, { ...IDLE_INPUT, ...input }, pitch, world);
  };
  run({ slot: GADGET + 1 }, 0.6);
  return { player, combat, run };
}

const stand = (id: number, team: 'blue' | 'red', x: number, z: number): Fighter & { body: PlayerState } =>
  ({ id, team, combat: createCombat(DEFAULT_LOADOUT), history: new History(), shieldUntil: 0, body: { ...createPlayer(x, 0, z), grounded: true } });

function use(id: string, owner: Fighter, others: Fighter[], { pitch = 0, pieces = [] as Piece[], seconds = 2 } = {}) {
  const { world, arena } = field(pieces);
  const { x, y, z } = owner.body!;
  arena.launch(owner, { weapon: weaponIndex(id), heavy: false, power: 1, rays: [aimRay(x, y + EYE, z, 0, pitch)] }, 0);
  for (let tick = 1; tick < seconds * TICK_RATE && arena.pack().flying.length > 0; tick++) {
    expect(arena.step(tick, [owner, ...others]).hits).toEqual([]);
  }
  return world;
}

describe('o que se usa em si mesmo', () => {
  it('energético acelera o passo e depois passa', () => {
    const pace = ({ player }: ReturnType<typeof holding>) => Math.hypot(player.vx, player.vz);
    const person = holding('energetico');
    person.run({ forward: 1 }, 1);
    const calm = pace(person);
    person.run({ fire: true }, 0.05);
    expect(person.combat.ammo[GADGET]).toBe(0);
    person.run({ forward: 1 }, 1);
    expect(pace(person)).toBeGreaterThan(calm * 1.25);
    person.run({ forward: -1 }, WEAPONS[weaponIndex('energetico')].rush / 2);
    person.run({ forward: 1 }, WEAPONS[weaponIndex('energetico')].rush / 2);
    expect(person.player.boost).toBe(0);
  });

  it('refri joga pra onde a pessoa olha, e olhando pra cima sobe', () => {
    const ahead = holding('refri-com-menta');
    ahead.run({ fire: true }, 0.03);
    expect(ahead.player.vz).toBeLessThan(-10);
    const up = holding('refri-com-menta');
    up.run({ fire: true }, 0.03, 1.4);
    expect(up.player.vy).toBeGreaterThan(9);
    expect(up.combat.ammo[GADGET]).toBe(0);
  });
});

describe('o que mexe com os outros', () => {
  it('berrante empurra o inimigo pra longe, e quem soprou fica', () => {
    const owner = stand(1, 'blue', 0, 0);
    const enemy = stand(2, 'red', 0, -3);
    const friend = stand(3, 'blue', 2, 0);
    use('berrante', owner, [enemy, friend]);
    expect(enemy.body.vz).toBeLessThan(-6);
    for (const { body } of [owner, friend]) expect(Math.hypot(body.vx, body.vy, body.vz)).toBe(0);
  });

  it('ralo puxa os dois lados pro meio', () => {
    const wall: Piece = { kind: 'block', at: [0, 0, -12], size: [12, 4, 0.5], material: 'stone' };
    const [left, right] = [stand(2, 'red', -4, -10), stand(3, 'red', 4, -10)];
    use('ralo', stand(1, 'blue', 0, 0), [left, right], { pieces: [wall] });
    expect(left.body.vx).toBeGreaterThan(3);
    expect(right.body.vx).toBeLessThan(-3);
  });
});

describe('atalho', () => {
  it('leva quem jogou até onde a porta caiu', () => {
    const owner = stand(1, 'blue', 0, 0);
    const world = use('atalho', owner, [], { pitch: 0.3 });
    expect(owner.body.z).toBeLessThan(-10);
    expect(isFree(world.solid, owner.body.x, owner.body.y, owner.body.z, PLAYER.height)).toBe(true);
  });

  it('contra a parede, para do lado de cá', () => {
    const wall: Piece = { kind: 'block', at: [0, 0, -6], size: [12, 6, 0.5], material: 'stone' };
    const owner = stand(1, 'blue', 0, 0);
    const world = use('atalho', owner, [], { pieces: [wall] });
    expect(owner.body.z).toBeGreaterThan(-5.75);
    expect(owner.body.z).toBeLessThan(-4);
    expect(isFree(world.solid, owner.body.x, owner.body.y, owner.body.z, PLAYER.height)).toBe(true);
  });

  it('quem morreu no caminho não vai', () => {
    const owner = stand(1, 'blue', 0, 0);
    owner.combat.health = 0;
    use('atalho', owner, []);
    expect(owner.body.z).toBe(0);
  });
});
