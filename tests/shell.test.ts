import { describe, expect, it } from 'vitest';
import { vila } from '../src/map/vila';
import { createWorld } from '../src/map/world';
import type { Piece } from '../src/pieces';
import { traceWorld } from '../src/sim/hitscan';

const FAR = 50;
const worldOf = (...pieces: Piece[]) => createWorld({ ...vila, pieces });
/** Tiro reto pro norte, saindo de 10 m ao sul. */
const shoot = (pieces: Piece[], x: number, y: number) => traceWorld(worldOf(...pieces), { x, y, z: 10, dx: 0, dy: 0, dz: -1 }, 20);

describe('tiro para no desenho, e não na caixa', () => {
  const pine: Piece = { kind: 'prop', model: 'pinheiro', at: [0, 0, 0] };

  it('passa do lado da ponta do pinheiro e para na copa', () => {
    expect(shoot([pine], 0.6, 4.6)).toBe(20);
    expect(shoot([pine], 0, 1.5)).toBeLessThan(10);
  });

  it('passa no vão da cerca e para na tábua', () => {
    const fence: Piece = { kind: 'fence', at: [0, 0, 0], length: 4 };
    const heights = Array.from({ length: 24 }, (_, i) => shoot([fence], 0.4, 0.05 + i * 0.04));
    expect(heights.some((distance) => distance === 20)).toBe(true);
    expect(heights.some((distance) => distance < 11)).toBe(true);
  });

  it('cortina e rede do gol não seguram bala, e a trave segura', () => {
    expect(shoot([{ kind: 'goal', at: [0, 0, 0] }], 0.5, 1)).toBe(20);
    expect(shoot([{ kind: 'goal', at: [0, 0, 0] }], 3, 1)).toBeLessThan(11);
    const closet: Piece = { kind: 'wardrobe', at: [0, 0, 0], turn: 2, cloth: 'wool_red' };
    expect(shoot([closet], 0.2, 1.2)).toBeGreaterThan(10);
  });

  it('de dentro de uma peça a bala sai', () => {
    const rock: Piece = { kind: 'rock', at: [0, 0, 0], size: [3, 2, 3] };
    expect(traceWorld(worldOf(rock), { x: 0, y: 0.8, z: 0, dx: 0, dy: 0, dz: -1 }, 10)).toBe(10);
  });

  it('chão e limite do mapa continuam segurando', () => {
    expect(traceWorld(worldOf(), { x: 0, y: 1, z: 0, dx: 0, dy: -1, dz: 0 }, FAR)).toBeCloseTo(1);
    expect(traceWorld(worldOf(), { x: 0, y: 1, z: 0, dx: 1, dy: 0, dz: 0 }, FAR)).toBeCloseTo(vila.halfSize[0]);
  });
});
