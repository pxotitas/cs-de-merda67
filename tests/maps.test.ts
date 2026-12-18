import { describe, expect, it } from 'vitest';
import { MAPS } from '../src/map';
import { deserto } from '../src/map/deserto';
import { rampas } from '../src/map/rampas';
import type { GameMap } from '../src/map/types';
import { vila } from '../src/map/vila';
import { createWorld } from '../src/map/world';
import { findFloor, isFree, moveHorizontal } from '../src/sim/collision';
import { PLAYER, TICK } from '../src/sim/config';
import { createPlayer, stepPlayer } from '../src/sim/player';
import { IDLE_INPUT, type PlayerInput, type PlayerState, type World } from '../src/sim/types';

const STEP = 0.5;
const key = (x: number, y: number, z: number) =>
  `${Math.round(x / STEP)},${Math.round(y / STEP)},${Math.round(z / STEP)}`;
const idle = IDLE_INPUT;

/** Anda por tudo que dá pra alcançar sem pular, saindo de um ponto. */
function explore({ solid }: World, x: number, z: number, height: number = PLAYER.height) {
  const start = { x, y: 0, z };
  const seen = new Map([[key(x, 0, z), start]]);
  const queue = [start];
  while (queue.length > 0) {
    const from = queue.pop()!;
    const near = solid.filter(
      (c) => c.minX < from.x + 2 && c.maxX > from.x - 2 && c.minZ < from.z + 2 && c.maxZ > from.z - 2,
    );
    for (const [axis, sign] of [['x', 1], ['x', -1], ['z', 1], ['z', -1]] as const) {
      const body = { ...from };
      let free = true;
      for (let i = 0; i < 5 && free; i++) {
        free = moveHorizontal(near, body, axis, (sign * STEP) / 5, height, true);
        body.y = findFloor(near, body.x, body.z, body.y, -1) ?? body.y;
      }
      if (!free) continue;
      const id = key(body.x, body.y, body.z);
      if (seen.has(id)) continue;
      seen.set(id, body);
      queue.push(body);
    }
  }
  return seen;
}

/** Chegou a menos de 1 m do ponto, na mesma altura? */
function reaches(seen: Map<string, { x: number; y: number; z: number }>, x: number, y: number, z: number) {
  return [...seen.values()].some((p) => Math.hypot(p.x - x, p.z - z) < 0.9 && Math.abs(p.y - y) < 0.5);
}

describe.each(MAPS.map((map) => [map.name, map] as const))('mapa %s', (_, map) => {
  const world = createWorld(map);

  it('tem 5 spawns livres pra cada time', () => {
    for (const team of ['blue', 'red']) expect(map.spawns.filter((s) => s.team === team)).toHaveLength(5);
    for (const s of map.spawns) expect(isFree(world.solid, s.x, s.y, s.z, PLAYER.height)).toBe(true);
  });

  it('a barreira segura quem pula feito doido', () => {
    const [x, z] = map.halfSize;
    for (let n = 0; n < 16; n++) {
      const player = createPlayer(map.spawns[0].x, map.spawns[0].y + 12, map.spawns[0].z);
      const yaw = (n / 16) * Math.PI * 2;
      for (let i = 0; i < 12 / TICK && player.y > map.voidY; i++) {
        stepPlayer(player, { ...idle, forward: 1, yaw: yaw + Math.sin(i / 90), jump: true, crouch: i % 40 > 20 }, world, TICK);
        expect(Math.abs(player.x)).toBeLessThan(x);
        expect(Math.abs(player.z)).toBeLessThan(z);
      }
    }
  });

  it('dá pra alcançar toda comida', () => {
    for (const { at: [x, y, z] } of map.snacks) {
      const spots = Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2).filter((angle) => {
        const [px, pz] = [x + Math.cos(angle) * 0.85, z + Math.sin(angle) * 0.85];
        const floor = findFloor(world.solid, px, pz, y + 0.1, -1);
        return floor !== null && isFree(world.solid, px, floor, pz, PLAYER.height);
      });
      expect(spots.length, `comida em ${x} ${y} ${z}`).toBeGreaterThan(3);
    }
  });

  it('tem um telão perto de cada spawn e lugar pra sortear quadros', () => {
    const screens = map.pieces.filter((p) => p.kind === 'picture' && p.image === 'baldi');
    expect(screens).toHaveLength(2);
    expect(map.posterSpots.length).toBeGreaterThanOrEqual(6);
  });

  it('cada lugar de quadro tem parede atrás e espaço na frente', () => {
    const solidAt = (x: number, y: number, z: number) =>
      world.solid.some((c) => x > c.minX && x < c.maxX && y > c.minY && y < c.maxY && z > c.minZ && z < c.maxZ);
    for (const { at: [x, y, z], turn = 0 } of map.posterSpots) {
      const angle = (turn * Math.PI) / 2;
      const front = [-Math.sin(angle), -Math.cos(angle)];
      const along = [Math.cos(angle), -Math.sin(angle)];
      for (const side of [-0.7, 0, 0.7]) {
        for (const up of [0.2, 1.4]) {
          const point = [x + along[0] * side, z + along[1] * side];
          const label = `quadro em ${x} ${y} ${z}`;
          expect(solidAt(point[0] - front[0] * 0.2, y + up, point[1] - front[1] * 0.2), label).toBe(true);
          expect(solidAt(point[0] + front[0] * 0.15, y + up, point[1] + front[1] * 0.15), label).toBe(false);
        }
      }
    }
  });
});

// Em rampas o caminho é outro, com teste próprio mais embaixo.
it.each(MAPS.filter((map) => map !== rampas).map((map) => [map.name, map] as const))('%s: dá pra ir a pé de um spawn até o do inimigo', (_, map) => {
  const walked = explore(createWorld(map), map.spawns[0].x, map.spawns[0].z);
  for (const spawn of map.spawns) expect(reaches(walked, spawn.x, 0, spawn.z), `spawn em ${spawn.x} ${spawn.z}`).toBe(true);
});

describe.each<[string, GameMap, [string, number, number, number][]]>([
  ['vila', vila, [['casa', 11, 0, 11], ['terraço', -14, 2, 10], ['guarda-roupa', 9.3, 0, 13.9], ['celeiro', 25.6, 0, 12], ['cemitério', -24.4, 0, 8], ['igreja', 14.6, 0, 27], ['estalagem, andar de cima', -13.6, 3.45, 27.4]]],
  ['deserto', deserto, [['galpão', 15, 0, 12], ['plataforma', -19, 1.5, 6], ['túnel', -8, 0, 11], ['guarda-roupa', 21.3, 0, 15.5], ['contêiner', 33.8, 0, 7], ['ruínas', -30.4, 0, 12], ['sobrado, andar de cima', -5, 3.45, 28], ['telhado do bazar', 13.6, 3.7, 28]]],
])('caminhos de %s', (_, map, places) => {
  const world = createWorld(map);
  const standing = explore(world, map.spawns[0].x, map.spawns[0].z);

  it('liga todos os spawns a pé', () => {
    for (const s of map.spawns) expect(reaches(standing, s.x, 0, s.z)).toBe(true);
  });

  it.each(places)('chega em: %s, dos dois lados', (_place, x, y, z) => {
    expect(reaches(standing, x, y, z)).toBe(true);
    expect(reaches(standing, -x, y, -z)).toBe(true);
  });

  it('entra nos montes de feno só agachado', () => {
    const crouching = explore(world, map.spawns[0].x, map.spawns[0].z, PLAYER.crouchHeight);
    for (const piece of map.pieces.filter((p) => p.kind === 'hay')) {
      const [x, , z] = piece.at;
      const inside = (seen: typeof standing) =>
        [...seen.values()].some((p) => Math.hypot(p.x - x, p.z - z) < 0.45 && p.y < 0.5);
      expect(inside(crouching)).toBe(true);
      expect(inside(standing)).toBe(false);
    }
  });
});

it('vila: o túnel do terraço só passa agachado', () => {
  const world = createWorld(vila);
  expect(isFree(world.solid, -16.75, 0, 10, PLAYER.crouchHeight)).toBe(true);
  expect(isFree(world.solid, -16.75, 0, 10, PLAYER.height)).toBe(false);
});

describe('percursos de rampas', () => {
  const world = createWorld(rampas);

  function play(player: PlayerState, decide: (p: PlayerState) => Partial<PlayerInput>) {
    for (let i = 0; i < 40 / TICK; i++) {
      stepPlayer(player, { ...idle, ...decide(player) }, world, TICK);
      if (player.y < -2) return 'caiu';
      if (player.grounded && player.y === 0 && Math.abs(player.z) < 20.5) return 'arena';
    }
    return `parou em ${player.x} ${player.y} ${player.z}`;
  }

  it('dá pra chegar na arena surfando', () => {
    const ridges = rampas.pieces.flatMap((p) => (p.kind === 'ramp' && p.at[2] > 0 ? [p] : []));
    const result = play(createPlayer(1.5, 22, 86), (p) => {
      if (p.grounded) return { forward: 1, jump: p.z < 81.6 };
      const next = ridges.find((r) => p.z > r.at[2] - r.size[2] / 2);
      if (!next) return {};
      const low = p.vx > 0.1 || p.y < next.at[1] + next.size[1] - 2.8;
      return low ? { right: -1 } : {};
    });
    expect(result).toBe('arena');
  });

  it('dá pra chegar na arena no bhop', () => {
    const result = play(createPlayer(-13, 22, 86), (p) => ({ forward: 1, jump: p.z < 81.6 }));
    expect(result).toBe('arena');
  });

  it('dá pra chegar na arena andando pelas escadas', () => {
    const result = play(createPlayer(14, 22, 86), () => ({ forward: 1 }));
    expect(result).toBe('arena');
  });
});
