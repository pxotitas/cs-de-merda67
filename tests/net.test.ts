import { describe, expect, it } from 'vitest';
import { rampas } from '../src/map/rampas';
import { vila } from '../src/map/vila';
import { decode, encode } from '../src/net/codec';
import { Interpolation } from '../src/net/interpolation';
import { cleanChat, cleanName, packCommand, quantizeYaw, readCommands, readHello, readHostEvent, readSnapshot, type CommandMessage, type Snapshot } from '../src/net/protocol';
import { ClientSession } from '../src/session/clientSession';
import { curral } from '../src/kart/tracks/curral';
import { favela } from '../src/map/favela';
import { DEFAULT_RULES, type MatchRules } from '../src/session/match';
import { KART } from '../src/sim/drive';
import { HostSession } from '../src/session/hostSession';
import type { LocalInput, SessionHooks } from '../src/session/session';
import { eyeOf } from '../src/sim/combat';
import { MOVE, TICK } from '../src/sim/config';
import { IDLE_INPUT, type PlayerInput } from '../src/sim/types';
import { cleanLoadout, weaponIndex } from '../src/sim/weapons';

const idle = IDLE_INPUT;
const keys = (input: Partial<PlayerInput>): LocalInput => ({ read: () => ({ input: { ...idle, ...input }, pitch: 0 }) });
const nothing = () => {};
const quiet: SessionHooks = { onRespawn: nothing, onStep: nothing, onShot: nothing, onHurt: nothing, onHit: nothing, onKill: nothing, onBlast: nothing };

interface Network {
  /** Atraso de ida, em segundos. */
  delay: number;
  jitter?: number;
  loss?: number;
}

/** Host e convidado ligados por uma rede de mentira, passando pelo binário como na vida real. */
function connect(map = vila, { delay, jitter = 0, loss = 0 }: Network, guest: LocalInput, clientHooks: Partial<SessionHooks> = {}, rules: MatchRules | null = null) {
  let now = 0;
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const wire: { at: number; deliver: () => void }[] = [];
  const post = (data: unknown, deliver: (data: unknown) => void) => {
    if (random() < loss) return;
    const copy = decode(encode(data));
    wire.push({ at: now + delay + random() * jitter, deliver: () => deliver(copy) });
  };

  const hostKeys: Partial<PlayerInput> = {};
  const host = new HostSession(map, 1, { name: 'host', character: 0 }, { read: () => ({ input: { ...idle, ...hostKeys }, pitch: 0 }) }, quiet, {
    onSnapshot: (forMember) => {
      const snapshot = forMember(member.id);
      if (snapshot) post(snapshot, (data) => client.receive(readSnapshot(data)!));
    },
    onKill: () => {},
  }, false, rules);
  // Peixe solto é sorteio, e aqui tudo precisa repetir igual.
  host['fish']['list'].length = 0;
  const member = host.addMember('visita');
  const errors: number[] = [];
  const client: ClientSession = new ClientSession(map, 1, 0, member.id, host.members, guest, { ...quiet, ...clientHooks }, (message: CommandMessage) => {
    post(message, (data) => {
      const read = readCommands(data)!;
      host.receive(member.id, read.commands, read.ping, read.seen);
    });
  }, undefined, () => now);
  host.enter();
  client.enter();

  const run = (seconds: number, frame = TICK) => {
    for (let t = 0; t < seconds; t += frame) {
      now += frame;
      for (let i = wire.length - 1; i >= 0; i--) if (wire[i].at <= now) wire.splice(i, 1)[0].deliver();
      host.advance(frame);
      client.advance(frame);
      errors.push(Math.hypot(client.correction.x, client.correction.y, client.correction.z));
    }
  };
  return { host, client, member, run, errors, hostKeys };
}

describe('previsão e host', () => {
  it('com 100 ms de ping, a previsão bate com o host', () => {
    const { host, client, member, run, errors } = connect(vila, { delay: 0.05 }, keys({ forward: 1, jump: true }));
    run(4);
    const real = host['seats'].get(member.id)!.state!;
    expect(Math.max(...errors)).toBeLessThan(0.001);
    expect(Math.hypot(client.player.x - real.x, client.player.z - real.z)).toBeLessThan(MOVE.runSpeed * 0.25);
    expect(client.player.z).not.toBeCloseTo(39.5, 0);
    expect(client.response).toBeGreaterThan(80);
    expect(client.response).toBeLessThan(160);
  });

  it('quem entra nasce olhando pro lado do spawn do time', () => {
    const yaws: number[] = [];
    const { run } = connect(vila, { delay: 0.05 }, keys({}), { onRespawn: (yaw) => yaws.push(yaw) });
    run(1);
    expect(yaws).toEqual([vila.spawns.find((s) => s.team === 'red')!.yaw]);
  });

  it('com rede ruim (perda de 15% e variação), a câmera quase não corrige', () => {
    const { run, errors } = connect(vila, { delay: 0.05, jitter: 0.04, loss: 0.15 }, keys({ forward: 1, right: 1 }));
    run(5);
    expect(Math.max(...errors)).toBeLessThan(0.3);
  });

  it('pilotando kart com 100 ms de ping, a previsão também bate', () => {
    const { client, run, errors } = connect(curral, { delay: 0.05 }, keys({ forward: 1, right: -1, jump: true }), {}, { ...DEFAULT_RULES, mode: 'kart' });
    run(5);
    errors.length = 0;
    run(3);
    expect(client.race).not.toBeNull();
    expect(client.player.ride).toBe(KART);
    expect(Math.hypot(client.player.vx, client.player.vz)).toBeGreaterThan(3);
    expect(Math.max(...errors)).toBeLessThan(0.05);
  });

  it('convidado entra num carro, dirige e o host vê o mesmo lugar', () => {
    let pressed = 0;
    const { host, client, member, run, errors } = connect(favela, { delay: 0.05 }, { read: () => ({ pitch: 0, input: { ...idle, forward: 1, use: pressed-- > 0 } }) });
    run(0.5);
    const seat = host['seats'].get(member.id)!;
    const [car] = host.world.cars!;
    Object.assign(seat.state!, { x: car.x + 1.7, y: 0, z: car.z, vx: 0, vz: 0, grounded: true });
    pressed = 60;
    run(1);
    errors.length = 0;
    run(1);
    expect(seat.state!.ride).toBe(0);
    expect(client.player.ride).toBe(0);
    expect(client.world.cars![0].driver).toBe(member.id);
    expect(Math.max(...errors)).toBeLessThan(0.05);
  });

  it('vê o host andando suave, sem voltar pra trás', () => {
    const { client, run, hostKeys } = connect(vila, { delay: 0.05, jitter: 0.03 }, keys({}));
    run(1);
    hostKeys.forward = 1;
    run(0.6);
    let last = client.others()[0].z;
    for (let i = 0; i < 60; i++) {
      run(TICK);
      const { z } = client.others()[0];
      expect(z).toBeLessThanOrEqual(last + 1e-6);
      expect(last - z).toBeLessThan(MOVE.runSpeed * TICK * 2.5);
      last = z;
    }
  });

  it('quem cai no vazio renasce pelo host', () => {
    const { client, run } = connect(rampas, { delay: 0.05 }, keys({ forward: -1 }));
    run(15);
    expect(client.player.y).toBeGreaterThan(rampas.voidY);
    expect(client['respawns']).toBeGreaterThan(1);
  });
});

describe('tiro pela rede', () => {
  it('com 120 ms de ping, acerta quem está andando na mira', () => {
    const hits: number[] = [];
    let kills = 0;
    const aim: { current: () => { yaw: number; pitch: number } } = { current: () => ({ yaw: 0, pitch: 0 }) };
    const look: LocalInput = {
      read: () => {
        const { yaw, pitch } = aim.current();
        return { pitch, input: { ...idle, yaw, fire: true } };
      },
    };
    const { host, client, member, run, hostKeys } = connect(vila, { delay: 0.06, jitter: 0.01 }, look, { onHit: (hit) => hits.push(hit.damage) });
    host['output'].onKill = () => kills++;
    run(0.3);
    // Frente a frente num gramado aberto, com o host correndo de lado.
    const guestSeat = host['seats'].get(member.id)!;
    const hostSeat = host['seats'].get(0)!;
    Object.assign(hostSeat.state!, { x: -6, y: 0, z: 36 });
    Object.assign(guestSeat.state!, { x: 0, y: 0, z: 39.5 });
    hostSeat.history.clear();
    hostSeat.shieldUntil = 0;
    hostKeys.right = 1;
    aim.current = () => {
      const enemy = client.others()[0];
      if (!enemy) return { yaw: 0, pitch: 0 };
      const eye = eyeOf(client.player);
      const flat = Math.hypot(enemy.x - client.player.x, enemy.z - client.player.z);
      const { kickPitch, kickYaw } = client.combat;
      return {
        yaw: quantizeYaw(Math.atan2(client.player.x - enemy.x, client.player.z - enemy.z) - kickYaw),
        pitch: Math.atan2(enemy.y + 1.2 - eye, flat) - kickPitch,
      };
    };
    run(2.2);
    expect(hits.length).toBeGreaterThanOrEqual(3);
    expect(kills).toBeGreaterThanOrEqual(1);
    expect(hostSeat.member.deaths).toBe(kills);
    expect(guestSeat.member.kills).toBe(kills);
  });

  it('projétil do convidado sai no host, voa até ele e avisa a explosão uma vez só', () => {
    const presses: Partial<PlayerInput> = {};
    const blasts: number[] = [];
    const input: LocalInput = { read: () => ({ pitch: -0.2, input: { ...idle, yaw: Math.PI, ...presses } }) };
    const { host, client, member, run } = connect(vila, { delay: 0.05, loss: 0.1 }, input, { onBlast: ({ weapon }) => blasts.push(weapon) });
    host.setLoadout(member.id, cleanLoadout([weaponIndex('arco')]));
    run(1.5);
    presses.fire = true;
    run(1.1);
    presses.fire = false;
    run(0.15);
    expect(client.loose.flying.map(([, weapon]) => weapon)).toEqual([weaponIndex('arco')]);
    run(2);
    expect(blasts).toEqual([weaponIndex('arco')]);
    presses.slot = 4;
    run(0.1);
    presses.slot = 0;
    run(0.6);
    presses.fire = true;
    run(0.1);
    presses.fire = false;
    run(3);
    // O abacate ainda pode levar um banco ou um vaso junto.
    expect(blasts.filter((weapon) => weapon !== weaponIndex('cacos'))).toEqual([weaponIndex('arco'), weaponIndex('abacate')]);
  });

  it('com 120 ms de ping, o pulo de rojão sai na hora e bate com o host', () => {
    let fire = false;
    const down: LocalInput = { read: () => ({ input: { ...idle, fire }, pitch: -1.5 }) };
    const { host, client, member, run, errors } = connect(vila, { delay: 0.06 }, down);
    run(0.5);
    host.setLoadout(member.id, cleanLoadout([weaponIndex('rojao')]));
    run(1.5);
    const floor = client.player.y;
    fire = true;
    run(0.1);
    // A resposta do host ainda não voltou.
    expect(client.player.y).toBeGreaterThan(floor + 0.1);
    fire = false;
    run(1);
    expect(Math.max(...errors)).toBeLessThan(0.05);
  });

  it('a arma prevista no cliente é igual à do host', () => {
    const { host, client, member, run } = connect(vila, { delay: 0.05 }, keys({ fire: true }));
    run(10);
    const real = host['seats'].get(member.id)!.combat;
    expect(client.combat.shots).toBeGreaterThan(30);
    expect(Math.abs(client.combat.shots - real.shots)).toBeLessThanOrEqual(3);
  });
});

describe('granada e bugiganga', () => {
  it.each([4, 5])('acabam no lugar %i, mesmo jogando sozinho', (slot) => {
    let tick = 0;
    const tapping: LocalInput = { read: () => ({ input: { ...idle, slot: tick < 5 ? slot : 0, fire: tick % 2 === 0 }, pitch: 0 }) };
    const host = new HostSession(vila, 1, { name: 'host', character: 0 }, tapping, quiet, undefined, true);
    host.arm(cleanLoadout([7, 0, 16, weaponIndex('abacate'), weaponIndex('gelo-seco')]));
    host.enter();
    const carried = () => host.combat.ammo[slot - 1] + host.combat.reserve[slot - 1];
    expect(carried()).toBe(2);
    for (; tick < 600; tick++) host.advance(TICK);
    expect(carried()).toBe(0);
    expect(host.combat.slot).toBe(0);
  });
});

describe('o host não confia em ninguém', () => {
  it('mandar entradas demais não deixa andar mais rápido', () => {
    const host = new HostSession(vila, 1, { name: 'host', character: 0 }, keys({}), quiet);
    const { id } = host.addMember('apressado');
    let seq = 0;
    for (let tick = 0; tick < 120; tick++) {
      const commands = Array.from({ length: 10 }, () => ({ seq: seq++, pitch: 0, input: { ...idle, forward: 1 } }));
      host.receive(id, commands, 0, 0);
      host.advance(TICK);
    }
    const spawn = vila.spawns.find((s) => s.team === 'red')!;
    const moved = Math.abs(host['seats'].get(id)!.state!.z - spawn.z);
    expect(moved).toBeLessThan(MOVE.runSpeed * 120 * TICK * 1.15);
  });

  it('mensagem torta é ignorada', () => {
    const good = packCommand({ seq: 1, input: { ...idle, yaw: 9, forward: 1 }, pitch: 5 });
    expect(readCommands({ epoch: 0, ping: 5, commands: [good] })!.commands[0].pitch).toBe(1.6);
    for (const bad of [null, 'oi', {}, { epoch: 0, commands: [[1, 2]] }, { epoch: 0, commands: [[1, 2, NaN, 0]] }, { epoch: 0, commands: Array(50).fill(good) }]) {
      expect(readCommands(bad)).toBeNull();
    }
    expect(readSnapshot({ tick: 1 } as Partial<Snapshot>)).toBeNull();
  });

  it('convidado também desconfia do host', () => {
    const member = { id: 1, name: 'a\u202e', team: 'verde', character: 999, verified: 'sim', playing: true, ping: -5, kills: 1, deaths: NaN };
    const event = readHostEvent({ type: 'members', members: [member] });
    expect(event).toEqual({
      type: 'members',
      members: [{ id: 1, name: 'a', team: 'blue', character: 0, verified: false, playing: true, ping: 0, kills: 1, deaths: 0 }],
    });
    for (const bad of [null, { type: 'hack' }, { type: 'members', members: Array(50).fill(member) }, { type: 'kill', weapon: 9999 }]) {
      expect(readHostEvent(bad)).toBeNull();
    }
  });

  it('a morte leva junto o nome da imagem que pegou, e ignora imagem que não existe', () => {
    const kill = { type: 'kill', epoch: 1, map: 'vila', seed: 1, killer: 1, victim: 1, weapon: 0, head: false };
    expect(readHostEvent({ ...kill, picture: 2 })).toMatchObject({ picture: 2 });
    for (const picture of [999, -1, 'x', undefined]) expect(readHostEvent({ ...kill, picture })).toMatchObject({ picture: undefined });
  });

  it('bilhete com formato errado é ignorado', () => {
    const hello = { type: 'hello', version: 1, name: 'px', character: 2 };
    expect(readHello({ ...hello, ticket: "'; drop table --" })?.ticket).toBeNull();
    expect(readHello({ ...hello, ticket: 'a1'.repeat(24) })?.ticket).toBe('a1'.repeat(24));
  });

  it('limpa e corta a conversa', () => {
    expect(cleanChat('  oi\u202e\n gente ')).toBe('oi gente');
    expect(cleanChat('a'.repeat(5000))).toHaveLength(120);
    expect(readHostEvent({ type: 'chat', from: 1, text: '\u0000' })).toBeNull();
    expect(readHostEvent({ type: 'chat', from: 1, text: 'oi', team: 'sim' })).toEqual({ type: 'chat', from: 1, text: 'oi', team: false });
  });

  it('limpa nomes', () => {
    expect(cleanName('  px\u202e\n  ')).toBe('px');
    expect(cleanName('')).toBe('sem nome');
    expect(cleanName('a'.repeat(50))).toHaveLength(16);
  });

  it('divide os times e enche em 10', () => {
    const host = new HostSession(vila, 1, { name: 'host', character: 0 }, keys({}), quiet);
    for (let i = 0; i < 9; i++) host.addMember(`p${i}`);
    expect(host.members.filter((m) => m.team === 'red')).toHaveLength(5);
    expect(host.isFull).toBe(true);
  });
});

describe('estado em binário', () => {
  it('todo número volta igual, e fica bem menor que em JSON', () => {
    const state = { epoch: 3, tick: 81234, self: [-12.3456789012, 0, 1 / 3, -0.0001, 1e9, 3.1416], others: [[4, -31.207, 0.06, 28.4, 1.234, -0.2, 3, 12]], bomb: null, broken: Array.from({ length: 60 }, (_, i) => i) };
    expect(decode(encode(state))).toEqual(state);
    expect(encode(state).byteLength).toBeLessThan(JSON.stringify(state).length / 2);
  });

  it('lixo vira null em vez de travar', () => {
    for (const bytes of [[], [0xc5, 255, 255, 255, 127], [0xc6, 9, 1], [0xff], Array(40).fill(0xa1), [0xc1, ...Array(30).fill(255)]]) {
      expect(decode(new Uint8Array(bytes).buffer)).toBeNull();
    }
    expect(decode('{"tick":1}')).toBeNull();
  });
});

it('rede boa mostra os outros mais perto do presente que rede ruim', () => {
  const shownLate = (jitter: number) => {
    const view = new Interpolation(0.1, true);
    for (let i = 1; i <= 1200; i++) view.push(i / 60, i / 60 + 0.03 + (i % 7 === 0 ? jitter : 0), []);
    return 1200 / 60 - view.shownAt(1200 / 60 + 0.03);
  };
  expect(shownLate(0.002)).toBeLessThan(0.06);
  expect(shownLate(0.08)).toBeGreaterThan(0.08);
});

it('com 15% de perda, cada acerto chega uma vez só', () => {
  const hits: number[] = [];
  const { host, member, run } = connect(vila, { delay: 0.04, loss: 0.15 }, keys({}), { onHit: ({ damage }) => hits.push(damage) });
  run(1);
  for (let damage = 1; damage <= 30; damage++) {
    host['settle']({ hits: [{ attacker: member.id, victim: 0, damage, head: false }], kills: [] });
    run(0.1);
  }
  run(0.5);
  expect(hits).toEqual(Array.from({ length: 30 }, (_, i) => i + 1));
});

it('com 100 ms de ping, dirigir, ir de carona e atirar pela janela chegam iguais dos dois lados', () => {
  const lot = { ...vila, pieces: [{ kind: 'car', at: [0, 0, 20] } as const] };
  const pressed: Partial<PlayerInput> = {};
  const { host, client, member, run, errors, hostKeys } = connect(lot, { delay: 0.05 }, { read: () => ({ input: { ...IDLE_INPUT, ...pressed }, pitch: 0 }) });
  run(0.5);
  const there = host['seats'].get(member.id)!;
  Object.assign(there.state!, { x: -1.6, y: 0, z: 20, vx: 0, vz: 0, grounded: true });
  Object.assign(host.player, { x: 1.6, y: 0, z: 20, vx: 0, vz: 0, grounded: true });
  run(0.5);
  pressed.use = true;
  run(0.3);
  pressed.use = false;
  hostKeys.use = true;
  run(0.2);
  hostKeys.use = false;
  expect(client.player).toMatchObject({ ride: 0, seat: 0 });
  expect(host.player).toMatchObject({ ride: 0, seat: 1 });
  run(0.5);
  errors.length = 0;
  pressed.forward = 1;
  run(1.5);
  expect(client.player.z).toBeLessThan(15);
  expect(Math.max(...errors)).toBeLessThan(0.3);
  const carona = client.others().find(({ id }) => id === 0)!;
  expect(carona).toMatchObject({ ride: 0, seat: 1 });
  expect(Math.hypot(host.player.x - there.state!.x, host.player.z - there.state!.z)).toBeLessThan(1.2);
  pressed.forward = 0;
  pressed.fire = true;
  run(1.2);
  expect(there.state!.out).toBeGreaterThan(5);
  expect(there.combat.shots).toBeGreaterThan(0);
  expect(client.combat.shots).toBeGreaterThanOrEqual(there.combat.shots);
  expect(host.others().find(({ id }) => id === member.id)!.lean).toBe(1);
});
