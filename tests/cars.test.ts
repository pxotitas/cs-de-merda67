import { describe, expect, it } from 'vitest';
import { favela } from '../src/map/favela';
import { vila } from '../src/map/vila';
import type { GameMap } from '../src/map/types';
import { createWorld } from '../src/map/world';
import { packGear, unpackGear } from '../src/net/gear';
import { packSelf, unpackSelf } from '../src/net/protocol';
import type { Piece } from '../src/pieces';
import { HostSession } from '../src/session/hostSession';
import type { SessionHooks } from '../src/session/session';
import { liftOf } from '../src/sim/cars';
import { createCombat } from '../src/sim/combat';
import { TICK } from '../src/sim/config';
import { ON_FOOT } from '../src/sim/drive';
import { CAR_HANDLING } from '../src/sim/driveConfig';
import { createPlayer, stepPlayer } from '../src/sim/player';
import { IDLE_INPUT, type PlayerInput } from '../src/sim/types';
import { DEFAULT_LOADOUT } from '../src/sim/weapons';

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
    const { press, me } = garage([{ kind: 'wall', at: [0, 0, 2], size: [12, 4, 1], material: 'stone' }]);
    press({ forward: 1 }, 3);
    expect(me().z).toBeGreaterThan(2.5 + 1.9);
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

  it('um carro é de um só: o segundo fica a pé', () => {
    const { host } = garage();
    const { id } = host.addMember('outro');
    const seat = host['seats'].get(id)!;
    host['spawn'](seat);
    Object.assign(seat.state!, { x: -1.6, y: 0, z: 10, grounded: true });
    host.receive(id, [{ seq: 0, pitch: 0, input: { ...IDLE_INPUT, use: true } }], 0, 0);
    host.advance(TICK + 1e-9);
    expect(seat.state!.ride).toBe(ON_FOOT);
  });

  it('a cabeça de quem dirige fica acima do teto', () => {
    const world = createWorld(favela);
    expect(world.cars).toHaveLength(10);
    for (const [i, car] of world.cars!.entries()) {
      const p = { ...createPlayer(car.x + 1.5 * Math.cos(car.yaw), 0, car.z - 1.5 * Math.sin(car.yaw)), grounded: true };
      stepPlayer(p, { ...IDLE_INPUT, use: true }, world, TICK);
      expect(p.ride).toBe(i);
      expect(p.y).toBeCloseTo(liftOf(car));
    }
  });

  it('o que o motorista está fazendo chega inteiro do outro lado', () => {
    const p = { ...createPlayer(1, 2, 3), ride: 4, heading: 1.25, drift: -40, boost: 12, star: 0, spin: 3 };
    expect(unpackSelf(packSelf(p, createCombat(DEFAULT_LOADOUT))).player).toEqual(p);
    expect(unpackGear(packGear(p))).toEqual({ ride: 4, drift: -1, boosting: true, starred: false, spinning: true });
    expect(unpackGear(packGear(createPlayer(0, 0, 0)))).toEqual({ ride: ON_FOOT, drift: 0, boosting: false, starred: false, spinning: false });
  });
});
