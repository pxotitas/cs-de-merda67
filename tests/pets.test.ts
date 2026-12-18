import { describe, expect, it } from 'vitest';
import type { Handler } from '../src/combat/bomb';
import { FISH, Pets } from '../src/combat/pets';
import { MAPS } from '../src/map';
import { vila } from '../src/map/vila';
import { createWorld } from '../src/map/world';
import { fishGeometry } from '../src/render/fish';
import { findFloor } from '../src/sim/collision';
import { PETS, TICK_RATE } from '../src/sim/config';
import { createPlayer } from '../src/sim/player';

const MOST_TRIANGLES = 900;

describe('peixes de tênis', () => {
  it.each(MAPS.map((map) => [map.name, map] as const))('%s: passeiam um minuto sem sair do mapa nem cair', (_, map) => {
    const world = createWorld(map);
    const pets = new Pets(map, world);
    for (let tick = 1; tick <= 60 * TICK_RATE; tick++) pets.step(tick, []);
    expect(pets.pack()).toHaveLength(PETS.count);
    for (const [, , x, y, z] of pets.pack()) {
      expect(Math.abs(x)).toBeLessThan(map.halfSize[0]);
      expect(Math.abs(z)).toBeLessThan(map.halfSize[1]);
      expect(findFloor(world.solid, x, z, y + 0.1, y - 1)).not.toBeNull();
    }
  });

  const alone = () => {
    const pets = new Pets({ ...vila, pieces: [] }, createWorld({ ...vila, pieces: [] }));
    const [pet, ...rest] = pets['list'];
    Object.assign(pet, { x: 0, y: 0, z: 0, speed: 0 });
    for (const other of rest) Object.assign(other, { x: 20, z: 20 });
    return { pets, pet };
  };

  it('segue quem chama e para do lado', () => {
    const { pets, pet } = alone();
    const body = createPlayer(1, 0, 0);
    const friend = (using: boolean): Handler => ({ id: 3, team: 'blue', alive: true, using, body });
    pets.step(1, [friend(true)]);
    body.x = 8;
    for (let tick = 2; tick < 4 * TICK_RATE; tick++) pets.step(tick, [friend(false)]);
    const gap = Math.hypot(pet.x - body.x, pet.z - body.z);
    expect(gap).toBeLessThan(PETS.heel + 0.2);
    expect(gap).toBeGreaterThan(PETS.heel - 0.3);
  });

  it('tiro estoura, parede na frente protege, e depois nasce outro', () => {
    const { pets } = alone();
    const ray = { x: 0, y: 0.4, z: 5, dx: 0, dy: 0, dz: -1 };
    expect(pets.shoot(ray, 3, 1)).toHaveLength(0);
    expect(pets.shoot(ray, 20, 1)).toHaveLength(1);
    expect(pets.pack()).toHaveLength(PETS.count - 1);
    pets.step(1 + PETS.backTicks, []);
    expect(pets.pack()).toHaveLength(PETS.count);
  });

  it('barulho assusta', () => {
    const { pets, pet } = alone();
    pets.scare({ x: 0, y: 0, z: 3 }, 1);
    for (let tick = 2; tick < TICK_RATE; tick++) pets.step(tick, []);
    expect(pet.z).toBeLessThan(-2);
  });

  it.each(FISH.map((name, i) => [name, i] as const))('%s cabe no limite de triângulos', (_, i) => {
    for (const pose of [0, 1, 2]) expect(fishGeometry(i, pose).index!.count / 3).toBeLessThanOrEqual(MOST_TRIANGLES);
  });
});
