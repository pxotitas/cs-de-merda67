import { describe, expect, it } from 'vitest';
import { BOMB_STATE } from '../src/combat/bomb';
import { sitesOf } from '../src/map/sites';
import { vila } from '../src/map/vila';
import { MONEY } from '../src/session/economy';
import { HostSession } from '../src/session/hostSession';
import { DEFAULT_RULES, PHASE, REASONS } from '../src/session/match';
import type { SessionHooks } from '../src/session/session';
import { isVacant } from '../src/sim/combat';
import { BOMB, SHOP, TICK, TICK_RATE } from '../src/sim/config';
import { GEAR, priceOf, soften } from '../src/sim/prices';
import { IDLE_INPUT, type PlayerInput } from '../src/sim/types';
import { WEAPONS, weaponIndex } from '../src/sim/weapons';

const nothing = () => {};
const hooks: SessionHooks = { onRespawn: nothing, onStep: nothing, onShot: nothing, onHurt: nothing, onHit: nothing, onKill: nothing, onBlast: nothing };
const [site] = sitesOf(vila);
const RIFLE = weaponIndex('cabuloso');
const SMG = weaponIndex('vespa');
const PISTOL = weaponIndex('cuspideira');
const GRENADE = weaponIndex('abacate');

/** Sala com o host no azul, que defende primeiro, e um vermelho. */
function room(rounds = 4) {
  const keys: Record<'blue' | 'red', Partial<PlayerInput>> = { blue: {}, red: {} };
  const host = new HostSession(vila, 1, { name: 'azul', character: 0 }, { read: () => ({ pitch: 0, input: { ...IDLE_INPUT, ...keys.blue } }) }, hooks, undefined, false, { ...DEFAULT_RULES, mode: 'casual', rounds });
  host.enter();
  host.addDummy('vermelho', 'red', 0, () => ({ pitch: 0, input: { ...IDLE_INPUT, ...keys.red } }));
  const [blue, red] = [host['seats'].get(0)!, host['seats'].get(1)!];
  const run = (seconds: number) => {
    for (let i = 0; i < seconds * TICK_RATE; i++) host.advance(TICK);
  };
  const kill = (victim: typeof blue, killer: typeof blue, weapon = RIFLE) => {
    victim.combat.health = 0;
    host['settle']({ hits: [], kills: [{ killer: killer.member.id, victim: victim.member.id, weapon, head: false }] });
  };
  const put = (seat: typeof blue, { x, y, z }: { x: number; y: number; z: number }) => Object.assign(seat.state!, { x, y, z, vx: 0, vy: 0, vz: 0 });
  const purse = (seat: typeof blue) => host['casual']!['economy'].of(seat.member.id);
  const start = () => run(SHOP.freezeTicks / TICK_RATE + 0.1);
  return { host, blue, red, keys, run, kill, put, purse, start };
}

describe('casual: bombona', () => {
  it('o vermelho planta, estoura e leva o round', () => {
    const { host, red, keys, run, put, start, purse } = room();
    start();
    expect(host['objective']!.viewFor('red', 1)![4]).toBe(red.member.id);
    put(red, site);
    keys.red.use = true;
    run(BOMB.plantTicks / TICK_RATE - 0.5);
    expect(host.bomb![0]).toBe(BOMB_STATE.carried);
    run(1);
    expect(host.bomb!.slice(0, 4)).toEqual([BOMB_STATE.armed, site.x, site.y, site.z]);
    expect(purse(red).money).toBe(MONEY.start + MONEY.plant);
    run(BOMB.fuseTicks / TICK_RATE + 1);
    expect(host.match!.slice(0, 2)).toEqual([PHASE.pause, 2]);
    expect(host.match![6]).toBe(1);
    expect(REASONS[host.match![10] - 1]).toBe('estouro');
    expect(red.combat.health).toBe(0);
    expect(purse(red).money).toBe(MONEY.start + MONEY.plant + MONEY.win.estouro);
  });

  it.each([[false, BOMB.defuseTicks], [true, BOMB.quickDefuseTicks]])('o azul desarma parado do lado (alicate: %s), e andar zera o trabalho', (pliers, ticks) => {
    const { host, blue, red, keys, run, put, start, purse } = room();
    start();
    purse(blue).pliers = pliers;
    put(red, site);
    keys.red.use = true;
    run(BOMB.plantTicks / TICK_RATE + 0.2);
    put(blue, site);
    keys.blue = { use: true };
    run(ticks / TICK_RATE - 1);
    keys.blue = { use: false };
    run(0.1);
    keys.blue = { use: true };
    run(2);
    expect(host.bomb![0]).toBe(BOMB_STATE.armed);
    run(ticks / TICK_RATE);
    expect(host.bomb![0]).toBe(BOMB_STATE.defused);
    expect(host.match![5]).toBe(1);
    expect(purse(red).money).toBe(MONEY.start + MONEY.plant + MONEY.loss[0] + MONEY.plantedAnyway);
  });

  it('quem defende não recebe onde a bombona está antes de plantarem', () => {
    const { host, run } = room();
    run(0.1);
    expect(host.bomb).toEqual([BOMB_STATE.carried, 0, 0, 0, -1, 1, 0, -1, 0]);
  });

  it('com a faca na mão, largar solta a bombona', () => {
    const { host, red, run, start } = room();
    start();
    red.combat.slot = 2;
    host.tradeFor(red.member.id, 'drop', 0);
    run(0.1);
    expect(host['objective']!.viewFor('red', 1)![0]).toBe(BOMB_STATE.loose);
  });

  it('quem carrega morre: sem ninguém pra plantar o azul leva', () => {
    const { host, blue, red, run, kill, start } = room();
    start();
    kill(red, blue);
    run(0.1);
    expect(host['objective']!.viewFor('red', 1)![0]).toBe(BOMB_STATE.loose);
    expect(host.match![5]).toBe(1);
  });
});

describe('casual: round', () => {
  it('começa parado na base, sem atirar, e solta quando a espera acaba', () => {
    const { host, blue, keys, run, start } = room();
    const { x, z } = blue.state!;
    keys.blue = { forward: 1, fire: true, jump: true };
    run(2);
    expect([blue.state!.x, blue.state!.z]).toEqual([x, z]);
    expect(blue.combat.shots).toBe(0);
    expect(host.match![0]).toBe(PHASE.freeze);
    start();
    expect(host.match![0]).toBe(PHASE.playing);
    expect(Math.hypot(blue.state!.x - x, blue.state!.z - z)).toBeGreaterThan(1);
  });

  it('na metade os times trocam de lado e o dinheiro recomeça', () => {
    const { host, blue, red, run, kill, start, purse } = room(4);
    for (let i = 0; i < 2; i++) {
      start();
      expect(host.bomb![5]).toBe(1);
      expect(blue.state!.z).toBeGreaterThan(0);
      kill(i === 0 ? red : blue, i === 0 ? blue : red);
      run(6.2);
    }
    expect(host.bomb![5]).toBe(0);
    expect(blue.state!.z).toBeLessThan(0);
    expect(red.state!.z).toBeGreaterThan(0);
    expect([purse(blue).money, purse(red).money]).toEqual([MONEY.start, MONEY.start]);
  });

  it('trocar de time no meio do round não ressuscita', () => {
    const { host, blue, run } = room();
    host.addDummy('outro', 'blue', 0, () => ({ pitch: 0, input: IDLE_INPUT }));
    host.addDummy('mais um', 'red', 0, () => ({ pitch: 0, input: IDLE_INPUT }));
    run(30);
    host.switchTeam(0);
    expect(blue.combat.health).toBe(0);
    run(5);
    expect(blue.combat.health).toBe(0);
  });
});

describe('casual: dinheiro e loja', () => {
  it('todo mundo começa de pistola e faca, com os outros lugares vagos', () => {
    const { blue } = room();
    expect([0, 1, 2, 3, 4].map((slot) => isVacant(blue.combat, slot))).toEqual([true, false, false, true, true]);
    expect(blue.combat.loadout[blue.combat.slot]).toBe(PISTOL);
  });

  it('toda arma de verdade que não é corpo a corpo tem preço', () => {
    const none = { vest: 0, helmet: false };
    WEAPONS.forEach(({ name, kind }, i) => expect(priceOf(i, none) !== null, name).toBe(kind !== 'faca' && kind !== 'cenário'));
  });

  it('compra, devolve pelo mesmo preço e não vende fiado', () => {
    const { host, blue, purse } = room();
    host.trade('buy', RIFLE);
    expect(isVacant(blue.combat, 0)).toBe(true);
    purse(blue).money = 5000;
    host.trade('buy', RIFLE);
    expect(blue.combat.loadout[0]).toBe(RIFLE);
    expect(blue.combat.slot).toBe(0);
    expect(purse(blue).money).toBe(5000 - priceOf(RIFLE, purse(blue).armor)!);
    host.trade('buy', SMG);
    expect(purse(blue).money).toBe(5000 - priceOf(SMG, purse(blue).armor)!);
    host.trade('sell', SMG);
    expect(purse(blue).money).toBe(5000);
    expect(isVacant(blue.combat, 0)).toBe(true);
    for (const item of [2.5, 999, -9, weaponIndex('bombona'), weaponIndex('peixeira')]) host.trade('buy', item);
    expect(purse(blue).money).toBe(5000);
  });

  it('granada é por unidade, até o limite, e não mexe na bugiganga', () => {
    const { host, blue, purse } = room();
    purse(blue).money = 5000;
    for (let i = 0; i < 4; i++) host.trade('buy', GRENADE);
    expect(blue.combat.ammo[3] + blue.combat.reserve[3]).toBe(2);
    expect(isVacant(blue.combat, 4)).toBe(true);
    expect(purse(blue).money).toBe(5000 - 2 * priceOf(GRENADE, purse(blue).armor)!);
  });

  it('a loja fecha longe da base e depois do tempo', () => {
    const { host, blue, put, run, purse, start } = room();
    purse(blue).money = 9000;
    expect(host.shop![0][4]).toBeGreaterThan(20);
    const home = { ...blue.state! };
    start();
    put(blue, { x: 0, y: 0, z: 10 });
    host.trade('buy', SMG);
    expect(isVacant(blue.combat, 0)).toBe(true);
    put(blue, home);
    run(SHOP.openTicks / TICK_RATE);
    host.trade('buy', SMG);
    expect(host.shop![0][4]).toBe(0);
    expect(isVacant(blue.combat, 0)).toBe(true);
  });

  it('quem sobrevive fica com tudo, e quem morre larga a arma e volta de pistola', () => {
    const { host, blue, red, kill, run, purse, start } = room();
    for (const seat of [blue, red]) {
      purse(seat).money = 9000;
      host.tradeFor(seat.member.id, 'buy', RIFLE);
      host.tradeFor(seat.member.id, 'buy', GEAR.helmet);
    }
    start();
    kill(red, blue, SMG);
    expect(host.guns).toHaveLength(1);
    expect(purse(blue).money).toBe(9000 - 2900 - 1000 + 600);
    run(6.2);
    expect(blue.combat.loadout[0]).toBe(RIFLE);
    expect(purse(blue).armor).toEqual({ vest: 100, helmet: true });
    expect(isVacant(red.combat, 0)).toBe(true);
    expect(purse(red)).toMatchObject({ money: 9000 - 3900 + MONEY.loss[0], armor: { vest: 0, helmet: false } });
    expect(host.guns).toHaveLength(0);
  });

  it('larga no chão, e o outro pega passando por cima', () => {
    const { host, blue, red, put, run, purse, start } = room();
    purse(blue).money = 9000;
    host.trade('buy', RIFLE);
    start();
    host.trade('drop', 0);
    expect(isVacant(blue.combat, 0)).toBe(true);
    const [[, weapon, x, y, z]] = host.guns;
    expect(weapon).toBe(RIFLE);
    put(red, { x, y, z });
    run(0.1);
    expect(red.combat.loadout[0]).toBe(RIFLE);
    expect(host.guns).toHaveLength(0);
  });

  it('perder seguido paga mais', () => {
    const { blue, red, kill, run, purse, start } = room(12);
    const paid: number[] = [];
    for (let i = 0; i < 3; i++) {
      start();
      const before = purse(red).money;
      kill(red, blue);
      run(0.1);
      paid.push(purse(red).money - before);
      run(6.1);
    }
    expect(paid).toEqual([1400, 1900, 2400]);
  });

  it('o colete segura o corpo, e a cabeça só com capacete', () => {
    const vest = { vest: 100, helmet: false };
    expect(soften(vest, 40, RIFLE, true)).toBe(40);
    expect(soften(vest, 40, RIFLE, false)).toBe(30);
    expect(vest.vest).toBeLessThan(100);
    expect(soften({ vest: 100, helmet: true }, 40, RIFLE, true)).toBe(30);
  });
});
