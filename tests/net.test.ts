import { describe, expect, it } from 'vitest';
import { rampas } from '../src/map/rampas';
import { vila } from '../src/map/vila';
import { cleanName, packCommand, readCommands, readSnapshot, type CommandMessage, type Snapshot } from '../src/net/protocol';
import { ClientSession } from '../src/session/clientSession';
import { HostSession } from '../src/session/hostSession';
import type { LocalInput } from '../src/session/session';
import { MOVE, TICK } from '../src/sim/config';
import type { PlayerInput } from '../src/sim/types';

const idle: PlayerInput = { forward: 0, right: 0, yaw: 0, jump: false, crouch: false, walk: false, sprint: false };
const keys = (input: Partial<PlayerInput>): LocalInput => ({ read: () => ({ input: { ...idle, ...input }, pitch: 0 }) });
const quiet = { onRespawn: () => {}, onStep: () => {} };

interface Network {
  /** Atraso de ida, em segundos. */
  delay: number;
  jitter?: number;
  loss?: number;
}

/** Host e convidado ligados por uma rede de mentira, passando por JSON como na vida real. */
function connect(map = vila, { delay, jitter = 0, loss = 0 }: Network, guest: LocalInput, onRespawn = (_yaw: number) => {}) {
  let now = 0;
  let seed = 7;
  const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const wire: { at: number; deliver: () => void }[] = [];
  const post = (data: unknown, deliver: (data: unknown) => void) => {
    if (random() < loss) return;
    const copy = JSON.parse(JSON.stringify(data)) as unknown;
    wire.push({ at: now + delay + random() * jitter, deliver: () => deliver(copy) });
  };

  const hostKeys: Partial<PlayerInput> = {};
  const host = new HostSession(map, 1, 'host', { read: () => ({ input: { ...idle, ...hostKeys }, pitch: 0 }) }, quiet, (forMember) => {
    const snapshot = forMember(member.id);
    if (snapshot) post(snapshot, (data) => client.receive(readSnapshot(data)!));
  });
  const member = host.addMember('visita');
  const errors: number[] = [];
  const client: ClientSession = new ClientSession(map, 1, 0, member.id, host.members, guest, { ...quiet, onRespawn }, (message: CommandMessage) => {
    post(message, (data) => {
      const read = readCommands(data)!;
      host.receive(member.id, read.commands, read.ping);
    });
  }, () => now);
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
    expect(client.ping).toBeGreaterThan(80);
    expect(client.ping).toBeLessThan(160);
  });

  it('quem entra nasce olhando pro lado do spawn do time', () => {
    const yaws: number[] = [];
    const { run } = connect(vila, { delay: 0.05 }, keys({}), (yaw) => yaws.push(yaw));
    run(1);
    expect(yaws).toEqual([vila.spawns.find((s) => s.team === 'red')!.yaw]);
  });

  it('com rede ruim (perda de 15% e variação), a câmera quase não corrige', () => {
    const { run, errors } = connect(vila, { delay: 0.05, jitter: 0.04, loss: 0.15 }, keys({ forward: 1, right: 1 }));
    run(5);
    expect(Math.max(...errors)).toBeLessThan(0.3);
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

describe('o host não confia em ninguém', () => {
  it('mandar entradas demais não deixa andar mais rápido', () => {
    const host = new HostSession(vila, 1, 'host', keys({}), quiet);
    const { id } = host.addMember('apressado');
    let seq = 0;
    for (let tick = 0; tick < 120; tick++) {
      const commands = Array.from({ length: 10 }, () => ({ seq: seq++, pitch: 0, input: { ...idle, forward: 1 } }));
      host.receive(id, commands, 0);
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

  it('limpa nomes', () => {
    expect(cleanName('  px\u202e\n  ')).toBe('px');
    expect(cleanName('')).toBe('sem nome');
    expect(cleanName('a'.repeat(50))).toHaveLength(16);
  });

  it('divide os times e enche em 10', () => {
    const host = new HostSession(vila, 1, 'host', keys({}), quiet);
    for (let i = 0; i < 9; i++) host.addMember(`p${i}`);
    expect(host.members.filter((m) => m.team === 'red')).toHaveLength(5);
    expect(host.isFull).toBe(true);
  });
});
