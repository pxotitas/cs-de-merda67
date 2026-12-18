import { describe, expect, it } from 'vitest';
import { PLAYER, TICK } from '../src/sim/config';
import { createPlayer, stepPlayer } from '../src/sim/player';
import type { Collider, PlayerInput } from '../src/sim/types';

const ground: Collider = { minX: -50, maxX: 50, minY: -1, maxY: 0, minZ: -50, maxZ: 50 };
const idle: PlayerInput = { forward: 0, right: 0, yaw: 0, jump: false, crouch: false, walk: false };
const block = (minZ: number, maxZ: number, maxY: number, minY = 0): Collider => ({
  minX: -2,
  maxX: 2,
  minY,
  maxY,
  minZ,
  maxZ,
});

function run(world: Collider[], input: Partial<PlayerInput>, seconds: number, player = createPlayer(0, 0, 0)) {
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
    expect(player.x).toBeLessThan(-4);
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
    for (let i = 0; i < 1.2 / TICK; i++) {
      stepPlayer(player, { ...idle, forward: -1 }, world, TICK);
      expect(player.grounded).toBe(true);
    }
    expect(player.y).toBeCloseTo(0);
  });

  it('passa agachado por baixo e não levanta dentro do teto', () => {
    const world = [ground, block(-8, -1, 3, 1.5)];
    expect(run(world, { forward: 1 }, 1).player.z).toBeGreaterThan(-1);
    const { player } = run(world, { forward: 1, crouch: true }, 1.5);
    expect(player.z).toBeLessThan(-2);
    stepPlayer(player, idle, world, TICK);
    expect(player.crouched).toBe(true);
  });

  it('bate a cabeça no teto', () => {
    const { highest } = run([ground, block(-5, 5, 3, 2)], { jump: true }, 1);
    expect(highest).toBeCloseTo(2 - PLAYER.height);
  });
});
