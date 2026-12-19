import { describe, expect, it } from 'vitest';
import { MAPS } from '../src/map';
import { BreakableField } from '../src/map/breakableField';
import { sitSpotsOf } from '../src/map/sitting';
import type { GameMap } from '../src/map/types';
import { vila } from '../src/map/vila';
import { createWorld } from '../src/map/world';
import { packSelf, unpackSelf } from '../src/net/protocol';
import type { Piece } from '../src/pieces';
import { createCombat } from '../src/sim/combat';
import { PLAYER, TICK } from '../src/sim/config';
import { isFree } from '../src/sim/collision';
import { traceWorld } from '../src/sim/hitscan';
import { createPlayer, stepPlayer } from '../src/sim/player';
import { SINK } from '../src/sim/sit';
import { IDLE_INPUT, type PlayerInput, type PlayerState, type World } from '../src/sim/types';
import { DEFAULT_LOADOUT } from '../src/sim/weapons';

const bench: Piece = { kind: 'bench', at: [0, 0, 0] };
const roomOf = (pieces: Piece[]): GameMap => ({ ...vila, pieces });
/** Em pé na frente do banco, perto do assento da direita. */
const infront = (): PlayerState => ({ ...createPlayer(0.45, 0, 1), grounded: true });
const step = (p: PlayerState, world: World, input: Partial<PlayerInput> = {}) => stepPlayer(p, { ...IDLE_INPUT, ...input }, world, TICK);

describe('sentar', () => {
  it('banco comprido tem dois lugares, e o aperto de usar senta no mais perto', () => {
    const world = createWorld(roomOf([bench]));
    expect(world.spots).toHaveLength(2);
    const p = infront();
    step(p, world, { use: true });
    const spot = world.spots![p.sitting];
    expect(spot.x).toBeCloseTo(0.45);
    expect(p).toMatchObject({ x: spot.x, z: spot.z, crouched: true, grounded: true });
    expect(p.y).toBeCloseTo(spot.y - SINK);
  });

  it('sentado não anda, e segurar usar não levanta', () => {
    const world = createWorld(roomOf([bench]));
    const p = infront();
    step(p, world, { use: true });
    const seated = { ...p };
    for (let i = 0; i < 30; i++) step(p, world, { use: i < 10, forward: 1, right: 1, crouch: i > 20 });
    expect(p).toMatchObject({ x: seated.x, y: seated.y, z: seated.z, sitting: seated.sitting, crouched: true });
  });

  it('a bunda encosta no assento desenhado, de costas pro encosto, com a peça girada pra qualquer lado', () => {
    const at = [0, 0, 0] as const;
    for (const turn of [0, 1, 2, 3] as const) {
      const seats: Piece[] = [{ kind: 'chair', at, turn }, { kind: 'bench', at, turn }, { kind: 'prop', model: 'sofa', at, turn }, { kind: 'prop', model: 'privada', at, turn }];
      for (const piece of seats) {
        const world = createWorld(roomOf([piece]));
        const name = `${piece.kind} ${turn}`;
        for (const { x, y, z, yaw } of world.spots!) {
          const above = 0.2;
          const from = { x, y: y + above, z };
          expect(traceWorld(world, { ...from, dx: 0, dy: -1, dz: 0 }, 2), name).toBeCloseTo(above, 1);
          const [backX, backZ] = [Math.sin(yaw), Math.cos(yaw)];
          expect(traceWorld(world, { ...from, dx: backX, dy: 0, dz: backZ }, 2), name).toBeLessThan(0.6);
          expect(traceWorld(world, { ...from, dx: -backX, dy: 0, dz: -backZ }, 2), name).toBe(2);
        }
      }
    }
  });

  it('solta e aperta de novo pra levantar, em pé no chão e num lugar livre', () => {
    const world = createWorld(roomOf([bench]));
    const p = infront();
    step(p, world, { use: true });
    step(p, world);
    step(p, world, { use: true });
    expect(p).toMatchObject({ sitting: -1, crouched: false, y: 0, grounded: true });
    for (let i = 0; i < 5; i++) step(p, world, { use: true });
    expect(p.sitting).toBe(-1);
    expect(isFree([...world.solid, ...world.surf], p.x, p.y, p.z, PLAYER.height)).toBe(true);
  });

  it('pular também levanta', () => {
    const world = createWorld(roomOf([bench]));
    const p = infront();
    step(p, world, { use: true });
    step(p, world);
    step(p, world, { jump: true });
    expect(p).toMatchObject({ sitting: -1, crouched: false });
  });

  it('longe do banco, usar não faz nada', () => {
    const world = createWorld(roomOf([bench]));
    const p = { ...createPlayer(8, 0, 8), grounded: true };
    step(p, world, { use: true });
    expect(p.sitting).toBe(-1);
  });

  it('banco quebrado não serve, e quem estava sentado levanta', () => {
    const map = roomOf([bench]);
    const world = createWorld(map);
    const field = new BreakableField(map, world);
    const p = infront();
    step(p, world, { use: true });
    expect(p.sitting).toBeGreaterThanOrEqual(0);
    field.setBroken([0]);
    step(p, world);
    expect(p.sitting).toBe(-1);
    step(p, world, { use: true });
    expect(p.sitting).toBe(-1);
    field.setBroken([]);
    step(p, world);
    step(p, world, { use: true });
    expect(p.sitting).toBeGreaterThanOrEqual(0);
  });

  it('o assento viaja pela rede junto com o resto do corpo', () => {
    const combat = createCombat(DEFAULT_LOADOUT);
    for (const sitting of [-1, 0, 1, 37]) {
      const p: PlayerState = { ...createPlayer(1, 2, 3), grounded: true, crouched: sitting >= 0, sitting, usedLast: sitting === 1 };
      expect(unpackSelf(packSelf(p, combat)).player).toEqual(p);
    }
  });

  it('de todo assento dos mapas dá pra levantar num lugar livre', () => {
    for (const map of MAPS) {
      const world = createWorld(map);
      const bodies = [...world.solid, ...world.surf];
      world.spots!.forEach((spot, sitting) => {
        const p: PlayerState = { ...createPlayer(spot.x, spot.y - SINK, spot.z), grounded: true, crouched: true, sitting };
        step(p, world, { use: true, yaw: spot.yaw });
        expect(isFree(bodies, p.x, p.y, p.z, PLAYER.height), `${map.name} ${sitting}`).toBe(true);
      });
    }
  });

  it('todo banco, cadeira, sofá e privada dos mapas tem assento', () => {
    for (const map of MAPS) {
      const seats = map.pieces.filter((piece) => piece.kind === 'chair' || piece.kind === 'bench' || (piece.kind === 'prop' && (piece.model === 'sofa' || piece.model === 'privada')));
      expect(sitSpotsOf(map).length, map.name).toBeGreaterThanOrEqual(seats.length);
    }
  });
});