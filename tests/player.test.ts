import { describe, expect, it } from 'vitest';
import { MOVE, PLAYER, TICK, SPRINT } from '../src/sim/config';
import { createPlayer, stepPlayer } from '../src/sim/player';
import { splitColliders } from '../src/sim/world';
import type { Collider, PlayerInput, PlayerState } from '../src/sim/types';

const ground: Collider = { minX: -50, maxX: 50, minY: -1, maxY: 0, minZ: -50, maxZ: 50 };
const idle: PlayerInput = { forward: 0, right: 0, yaw: 0, jump: false, crouch: false, walk: false, sprint: false };
const block = (minZ: number, maxZ: number, maxY: number, minY = 0): Collider => ({
  minX: -2,
  maxX: 2,
  minY,
  maxY,
  minZ,
  maxZ,
});

function run(colliders: Collider[], input: Partial<PlayerInput>, seconds: number, player = createPlayer(0, 0, 0)) {
  const world = splitColliders(colliders);
  let highest = player.y;
  for (let i = 0; i < seconds / TICK; i++) {
    stepPlayer(player, { ...idle, ...input }, world, TICK);
    highest = Math.max(highest, player.y);
  }
  return { player, highest };
}

describe('movimento', () => {
  it('cai e para no chão', () => {
    const { player } = run([ground], {}, 1, createPlayer(0, 2, 0));
    expect(player.y).toBe(0);
    expect(player.grounded).toBe(true);
  });

  it('anda pra frente na direção do yaw', () => {
    const { player } = run([ground], { forward: 1, yaw: Math.PI / 2 }, 1);
    expect(player.x).toBeLessThan(-3);
    expect(player.z).toBeCloseTo(0);
  });

  it('encosta na parede sem atravessar', () => {
    const { player } = run([ground, block(-3, -2, 3)], { forward: 1 }, 2);
    expect(player.z).toBeCloseTo(-2 + PLAYER.halfWidth);
  });

  it('sobe degrau baixo, mas não caixa', () => {
    expect(run([ground, block(-8, -2, 0.5)], { forward: 1 }, 1).player.y).toBeCloseTo(0.5);
    expect(run([ground, block(-8, -2, 1)], { forward: 1 }, 1).player.y).toBe(0);
  });

  it('encostado numa caixa de 1 m, pula em cima dela', () => {
    const world = [ground, block(-12, -2, 1)];
    const { player } = run(world, { forward: 1 }, 1);
    run(world, { forward: 1, jump: true }, 0.1, player);
    run(world, { forward: 1 }, 1, player);
    expect(player.z).toBeLessThan(-2.3);
    expect(player.y).toBe(1);
  });

  it('sobe e desce rampa sem sair do chão', () => {
    const ramp: Collider = { ...block(-6, -2, 2), uphill: 'north' };
    const world = [ground, ramp, block(-12, -6, 2)];
    const { player } = run(world, { forward: 1 }, 1.4);
    expect(player.y).toBeCloseTo(2);
    for (let i = 0; i < 1.5 / TICK; i++) {
      stepPlayer(player, { ...idle, forward: -1 }, splitColliders(world), TICK);
      expect(player.grounded).toBe(true);
    }
    expect(player.y).toBeCloseTo(0);
  });

  it('passa agachado por baixo e não levanta dentro do teto', () => {
    const world = [ground, block(-8, -1, 3, 1.5)];
    expect(run(world, { forward: 1 }, 1).player.z).toBeGreaterThan(-1);
    const { player } = run(world, { forward: 1, crouch: true }, 2);
    expect(player.z).toBeLessThan(-2);
    stepPlayer(player, idle, splitColliders(world), TICK);
    expect(player.crouched).toBe(true);
  });

  it('bate a cabeça no teto', () => {
    const { highest } = run([ground, block(-5, 5, 3, 2)], { jump: true }, 1);
    expect(highest).toBeCloseTo(2 - PLAYER.height);
  });

  it('pulo agachado alcança caixa de 1,5 m, pulo normal não', () => {
    const world = [ground, block(-12, -2, 1.5)];
    const jump = (crouch: boolean) => {
      const { player } = run(world, { forward: 1 }, 1);
      run(world, { forward: 1, jump: true }, 0.05, player);
      run(world, { forward: 1, crouch }, 1.2, player);
      return player.y;
    };
    expect(jump(false)).toBe(0);
    expect(jump(true)).toBe(1.5);
  });

  const speedOf = (p: PlayerState) => Math.hypot(p.vx, p.vz);

  it('bhop: segurar W e espaço acelera até o limite, e parar de pular devolve a corrida', () => {
    const { player } = run([ground], { forward: 1 }, 1.5);
    expect(speedOf(player)).toBeCloseTo(MOVE.runSpeed, 1);
    run([ground], { forward: 1, jump: true }, 7, player);
    expect(speedOf(player)).toBeCloseTo(MOVE.hopMaxSpeed, 1);
    player.z = 0;
    run([ground], { forward: 1 }, 2, player);
    expect(speedOf(player)).toBeCloseTo(MOVE.runSpeed, 1);
  });

  it('corrida: anda mais rápido, gasta o fôlego e só volta depois de recuperar', () => {
    const { player } = run([ground], { forward: 1, sprint: true }, 2);
    expect(speedOf(player)).toBeCloseTo(SPRINT.speed, 1);
    run([ground], { forward: 1, sprint: true }, SPRINT.drainTime, player);
    expect(player.winded).toBe(true);
    expect(speedOf(player)).toBeCloseTo(MOVE.runSpeed, 1);
    run([ground], {}, SPRINT.refillTime + 0.5, player);
    expect(player.stamina).toBe(1);
    expect(player.winded).toBe(false);
  });

  it('corrida: não vale de lado, de costas, agachado nem em silêncio', () => {
    for (const keys of [{ right: 1 }, { forward: -1 }, { forward: 1, crouch: true }, { forward: 1, walk: true }]) {
      const { player } = run([ground], { ...keys, sprint: true }, 2);
      expect(speedOf(player)).toBeLessThan(MOVE.runSpeed * 1.02);
      expect(player.stamina).toBe(1);
    }
  });

  it('raspar numa quina desvia em vez de parar', () => {
    const post: Collider = { minX: 0.1, maxX: 0.4, minY: 0, maxY: 3, minZ: -3, maxZ: -2.7 };
    const { player } = run([ground, post], { forward: 1 }, 1.2);
    expect(player.z).toBeLessThan(-3.5);
  });
});

describe('surf', () => {
  const ramp: Collider = { minX: 0, maxX: 3, minY: 0, maxY: 5, minZ: -60, maxZ: 10, uphill: 'west' };
  const start = () => ({ ...createPlayer(1.5, 4, 0), vz: -8 });

  it('escorrega pra baixo sem apertar nada', () => {
    const { player } = run([ramp], {}, 0.8, start());
    expect(player.grounded).toBe(false);
    expect(player.x).toBeGreaterThan(2.2);
  });

  it('apertando contra a rampa, fica nela e segue em frente', () => {
    const { player } = run([ramp], { right: -1 }, 3, start());
    expect(player.x).toBeLessThan(3);
    expect(player.y).toBeGreaterThan(0.2);
    expect(player.z).toBeLessThan(-18);
  });

  it('as pontas e o lado de trás são parede', () => {
    const { player } = run([ground, ramp], { forward: 1 }, 2, createPlayer(1.5, 0, 12));
    expect(player.z).toBeCloseTo(10 + PLAYER.halfWidth);
    const back = run([ground, ramp], { right: 1 }, 2, createPlayer(-3, 0, 0)).player;
    expect(back.x).toBeCloseTo(-PLAYER.halfWidth);
  });
});
