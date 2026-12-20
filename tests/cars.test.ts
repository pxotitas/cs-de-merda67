import { describe, expect, it } from 'vitest';
import { MAPS } from '../src/map';
import { favela } from '../src/map/favela';
import { vila } from '../src/map/vila';
import type { GameMap } from '../src/map/types';
import { createWorld } from '../src/map/world';
import { packGear, unpackGear } from '../src/net/gear';
import { packSelf, unpackSelf } from '../src/net/protocol';
import type { Piece } from '../src/pieces';
import { HostSession } from '../src/session/hostSession';
import type { SessionHooks } from '../src/session/session';
import { CABINS, LEAN, carCenter, seatPlace } from '../src/sim/cabin';
import { ZONE, isBroken, traceCars } from '../src/sim/carHull';
import { centerOf } from '../src/sim/cars';
import { traceWorld } from '../src/sim/hitscan';
import { createCombat } from '../src/sim/combat';
import { PLAYER, TICK } from '../src/sim/config';
import { ON_FOOT } from '../src/sim/drive';
import { CAR_HANDLING } from '../src/sim/driveConfig';
import { createPlayer, stepPlayer } from '../src/sim/player';
import { IDLE_INPUT, type PlayerInput } from '../src/sim/types';
import { DEFAULT_LOADOUT, WEAPONS, type Loadout } from '../src/sim/weapons';

const quiet: SessionHooks = { onRespawn() {}, onStep() {}, onBlast() {}, onHurt() {}, onHit() {}, onKill() {}, onShot() {} };
const lot = (pieces: Piece[]): GameMap => ({ ...vila, id: 'vila', pieces: [{ kind: 'car', at: [0, 0, 10] }, ...pieces] });

/** Uma partida com um motorista do lado do carro. */
function garage(pieces: Piece[] = []) {
  const keys: Partial<PlayerInput> = {};
  const host = new HostSession(lot(pieces), 1, { name: 'motorista', character: 0 }, { read: () => ({ input: { ...IDLE_INPUT, ...keys }, pitch: 0 }) }, quiet);
  host.enter();
  const press = (wanted: Partial<PlayerInput>, seconds: number) => {
    for (const key of Object.keys(keys)) delete keys[key as keyof PlayerInput];
    Object.assign(keys, wanted);
    for (let i = 0; i < seconds / TICK; i++) host.advance(TICK + 1e-9);
  };
  Object.assign(host.player, { x: 1.6, y: 0, z: 10, grounded: true });
  press({ use: true }, TICK * 2);
  press({}, TICK * 2);
  return { host, press, me: () => host.player };
}

describe('carros', () => {
  it('entra, acelera até o limite, e sai do lado', () => {
    const { host, press, me } = garage();
    expect(me().ride).toBe(0);
    press({ forward: 1 }, 1.5);
    expect(me().z).toBeLessThan(5);
    expect(Math.hypot(me().vx, me().vz)).toBeGreaterThan(6);
    expect(Math.hypot(me().vx, me().vz)).toBeLessThanOrEqual(CAR_HANDLING.top + 0.01);
    press({ use: true }, TICK);
    expect(me()).toMatchObject({ ride: ON_FOOT, crouched: false });
    const [car] = host.world.cars!;
    expect(car.driver).toBe(-1);
    expect(Math.hypot(car.x - me().x, car.z - me().z)).toBeGreaterThan(1.2);
    expect(host.world.parked!.length).toBe(3);
  });

  it('vira pro lado da tecla', () => {
    const { press, me } = garage();
    press({ forward: 1, right: 1 }, 1.2);
    expect(me().x).toBeGreaterThan(0.8);
  });

  it('não atravessa parede', () => {
    const { host, press } = garage([{ kind: 'wall', at: [0, 0, 2], size: [12, 4, 1], material: 'stone' }]);
    press({ forward: 1 }, 3);
    expect(host.world.cars![0].z).toBeGreaterThan(2.5 + 1.9);
  });

  it('atropela inimigo com crédito, e amigo só voa', () => {
    for (const team of ['red', 'blue'] as const) {
      const { host, press } = garage();
      host.addDummy('pedestre', team, 0, () => ({ input: IDLE_INPUT, pitch: 0 }));
      const victim = host['seats'].get(1)!;
      victim.shieldUntil = 0;
      Object.assign(victim.state!, { x: 0, y: 0, z: -4, grounded: true });
      press({ forward: 1 }, 2.4);
      expect(victim.state!.z).toBeLessThan(-4.5);
      expect(victim.member.deaths).toBe(team === 'red' ? 1 : 0);
      expect(host.members[0].kills).toBe(team === 'red' ? 1 : 0);
    }
  });

  it('quebra vaso e caixote no caminho sem parar', () => {
    const { host, press, me } = garage([{ kind: 'pot', at: [0, 0, 4] }, { kind: 'chair', at: [0.5, 0, 1] }]);
    press({ forward: 1 }, 1.9);
    expect(host.loose.broken).toHaveLength(2);
    expect(me().z).toBeLessThan(-1);
  });

  it('quem chega depois vai de carona, anda junto e desce do seu lado', () => {
    const { host, press } = garage();
    const { id } = host.addMember('carona');
    const seat = host['seats'].get(id)!;
    host['spawn'](seat);
    Object.assign(seat.state!, { x: 1.6, y: 0, z: 10, grounded: true });
    let seq = 0;
    const tap = (input: Partial<PlayerInput>) => {
      host.receive(id, [{ seq: seq++, pitch: 0, input: { ...IDLE_INPUT, ...input } }], 0, 0);
      host.advance(TICK + 1e-9);
    };
    tap({ use: true });
    tap({});
    expect(seat.state).toMatchObject({ ride: 0, seat: 1 });
    press({ forward: 1 }, 1.5);
    const [car] = host.world.cars!;
    expect(car.z).toBeLessThan(5);
    expect(Math.hypot(seat.state!.x - car.x, seat.state!.z - car.z)).toBeLessThan(1);
    tap({ use: true });
    expect(seat.state!.ride).toBe(ON_FOOT);
    expect(seat.state!.x).toBeGreaterThan(car.x + 1);
    expect(car.taken).toBe(1);
  });

  it('a favela tem mais carro que qualquer outro mapa', () => {
    const count = (map: GameMap) => createWorld(map).cars!.length;
    const others = MAPS.filter((map) => map !== favela);
    expect(Math.max(...others.map(count))).toBeLessThan(count(favela));
    expect(others.filter((map) => count(map) > 0).length).toBeGreaterThanOrEqual(7);
  });

  it('todo mundo cabe debaixo do teto, e o banco do motorista vem primeiro', () => {
    const world = createWorld(favela);
    expect(world.cars).toHaveLength(16);
    for (const [i, car] of world.cars!.entries()) {
      const p = { ...createPlayer(car.x + 1.5 * Math.cos(car.yaw), 0, car.z - 1.5 * Math.sin(car.yaw)), grounded: true };
      stepPlayer(p, { ...IDLE_INPUT, use: true }, world, TICK);
      expect(p).toMatchObject({ ride: i, seat: 0 });
      expect(p.y + PLAYER.crouchHeight).toBeLessThan(car.y + car.cabin.roof);
      const back = centerOf(p, car);
      expect([back.x, back.y, back.z].map((n, axis) => n - [car.x, car.y, car.z][axis])).toEqual([0, 0, 0].map((n) => expect.closeTo(n)));
    }
  });

  it('o lugar do banco e o meio do carro são contas de ida e volta', () => {
    for (const cabin of Object.values(CABINS)) for (const seat of [0, 1, 2, 3]) for (const lean of [0, 0.4, 1]) {
      const back = carCenter(seatPlace({ x: 3, y: 1, z: -2 }, 0.7, cabin, seat, lean), 0.7, cabin, seat, lean);
      expect([back.x, back.y, back.z]).toEqual([expect.closeTo(3), expect.closeTo(1), expect.closeTo(-2)]);
    }
  });

  it('segurar o gatilho põe o corpo pra fora antes do primeiro tiro', () => {
    const { host, press, me } = garage();
    press({ fire: true }, TICK * (LEAN.ticks - 2));
    expect(host.combat.shots).toBe(0);
    const inside = me().x;
    press({ fire: true }, 1);
    expect(host.combat.shots).toBeGreaterThan(0);
    expect(me().x).toBeLessThan(inside);
    expect(me().x).toBeLessThan(-0.9);
    press({}, 1.2);
    expect(me().out).toBe(0);
  });

  it('bala acha pneu, vidro e motor no carro torto, e vidro quebrado deixa passar', () => {
    const world = createWorld(lot([]));
    const [car] = world.cars!;
    const side = (y: number, z: number) => traceCars(world, { x: -10, y, z: 10 + z, dx: 1, dy: 0, dz: 0 }, 50);
    expect(side(0.3, car.cabin.axles[0])!.zone).toBe(ZONE.tires);
    expect(side(0.3, car.cabin.axles[1])!.zone).toBe(ZONE.tires + 2);
    expect(side(1.35, 0)!.zone).toBe(ZONE.leftGlass);
    expect(side(0.8, 0)!.zone).toBe(ZONE.body);
    expect(side(0.8, -1.6)!.zone).toBe(ZONE.engine);
    expect(side(2.2, 0)).toBeNull();
    car.damage = 1 << ZONE.leftGlass;
    expect(side(1.35, 0)!.zone).toBe(ZONE.rightGlass);
    expect(traceWorld(world, { x: -10, y: 1.35, z: 10, dx: 1, dy: 0, dz: 0 }, 20, { sight: true })).toBe(20);
    car.yaw = Math.PI / 2;
    expect(traceCars(world, { x: -10, y: 1.35, z: 10, dx: 1, dy: 0, dz: 0 }, 50)!.zone).toBe(ZONE.windshield);
  });

  it('vidro segura o primeiro tiro, e o próximo pega quem está dentro', () => {
    const { host } = garage();
    const { id } = host.addMember('atirador');
    const seat = host['seats'].get(id)!;
    seat.loadout = [WEAPONS.findIndex((weapon) => weapon.id === 'marretinha'), ...DEFAULT_LOADOUT.slice(1)] as unknown as Loadout;
    host['spawn'](seat);
    host['seats'].get(0)!.shieldUntil = 0;
    const driver = host.player;
    const eye = driver.y + PLAYER.crouchHeight - 0.3;
    const from = { x: driver.x - 6, y: eye, z: driver.z, dx: 1, dy: 0, dz: 0 };
    const weapon = seat.combat.loadout[0];
    const shoot = () => {
      seat.seen = host['tickCount'];
      host['resolve'](seat, { weapon, heavy: false, rays: [from], power: 1 });
    };
    host.advance(TICK + 1e-9);
    shoot();
    expect(host.combat.health).toBe(100);
    expect(isBroken(host.world.cars![0], ZONE.leftGlass)).toBe(true);
    shoot();
    expect(host.combat.health).toBeLessThan(100);
  });

  it('um pneu furado deixa lento, e dois param o carro', () => {
    const reach = (damage: number) => {
      const { host, press, me } = garage();
      host.world.cars![0].damage = damage;
      press({ forward: 1 }, 2);
      return 10 - me().z;
    };
    const [whole, limping, dead] = [reach(0), reach(1), reach(3)];
    expect(limping).toBeLessThan(whole * 0.6);
    expect(limping).toBeGreaterThan(1);
    expect(dead).toBeLessThan(0.2);
    expect(reach(1 << ZONE.engine)).toBeLessThan(0.2);
  });

  it('derruba cone, orelhão e poste sem parar, e conta pra que lado caíram', () => {
    const { host, press, me } = garage([{ kind: 'prop', model: 'cone', at: [0, 0, 5] }, { kind: 'payphone', at: [0.6, 0, 2] }, { kind: 'pole', at: [-0.5, 0, 0] }]);
    press({ forward: 1 }, 2);
    expect(me().z).toBeLessThan(-1.5);
    const { knocks, broken } = host.loose;
    expect(knocks).toHaveLength(3);
    expect(broken).toHaveLength(3);
    for (const [, way, force] of knocks) {
      expect(Math.cos(way)).toBeLessThan(-0.9);
      expect(force).toBeGreaterThan(2);
    }
  });

  it('joga caixa, mesa e barril pro alto, e só quebra quando cai', () => {
    const { host, press } = garage([{ kind: 'fragile', look: 'caixote', size: [1, 1, 1], at: [0, 0, 5] }, { kind: 'barrel', at: [0.4, 0, 3] }]);
    const landed: number[] = [];
    const blasts = host['arena'];
    const announce = blasts.onBlast;
    blasts.onBlast = (weapon, at) => {
      landed.push(at.z);
      announce(weapon, at);
    };
    for (let i = 0; i < 120 && host.loose.knocks.length === 0; i++) press({ forward: 1 }, TICK);
    expect(host.loose.broken).toHaveLength(1);
    expect(landed).toHaveLength(0);
    press({ forward: 1 }, 2.5);
    expect(host.loose.knocks).toHaveLength(0);
    expect(host.loose.broken).toHaveLength(2);
    // Só o barril explode, e longe de onde estava.
    expect(landed).toHaveLength(1);
    expect(landed[0]).toBeLessThan(1.5);
  });

  it('o que o motorista está fazendo chega inteiro do outro lado', () => {
    const p = { ...createPlayer(1, 2, 3), ride: 4, seat: 2, out: 7, heading: 1.25, drift: -40, boost: 12, star: 0, spin: 3 };
    expect(unpackSelf(packSelf(p, createCombat(DEFAULT_LOADOUT))).player).toEqual(p);
    expect(unpackGear(packGear(p))).toEqual({ ride: 4, seat: 2, drift: -1, boosting: true, starred: false, spinning: true, reloading: false });
    expect(unpackGear(packGear(createPlayer(0, 0, 0)))).toEqual({ ride: ON_FOOT, seat: 0, drift: 0, boosting: false, starred: false, spinning: false, reloading: false });
  });
});
