import { describe, expect, it } from 'vitest';
import { boxesOf } from '../src/kart/boxes';
import { drawItem, ITEMS, itemIndex, type ItemId } from '../src/kart/items';
import { Race, type Racer } from '../src/kart/race';
import { isRaceView, RACE_PHASE } from '../src/kart/raceView';
import { curral } from '../src/kart/tracks/curral';
import { TRACKS } from '../src/kart/tracks';
import { mapsFor, MAPS } from '../src/map';
import { createWorld } from '../src/map/world';
import { decode, encode } from '../src/net/codec';
import { createSoloRace } from '../src/session/soloRace';
import type { SessionHooks } from '../src/session/session';
import { TICK, TICK_RATE } from '../src/sim/config';
import { KART } from '../src/sim/drive';
import { DRIVE, KART_RULES } from '../src/sim/driveConfig';
import { createPlayer, stepPlayer } from '../src/sim/player';
import { IDLE_INPUT, type PlayerInput } from '../src/sim/types';

const quiet: SessionHooks = { onRespawn() {}, onStep() {}, onBlast() {}, onHurt() {}, onHit() {}, onKill() {}, onShot() {} };
const world = createWorld(curral);
const track = world.track!;
const GREEN = 5 * TICK_RATE;

/** Dois karts já depois da largada, o 1 na frente do 2. */
function duel(gap = 12) {
  const race = new Race(curral, track, 1, 0, () => 0);
  const racers = [0, 1].map((i): Racer => {
    race.enlist(i);
    const { x, y, z, dx, dz } = track.at(60 - i * gap);
    return { id: i, body: { ...createPlayer(x, y + DRIVE.kartSeat, z), ride: KART, heading: Math.atan2(-dx, -dz), grounded: true }, fire: false, backward: false };
  });
  let tick = GREEN;
  race.step(tick, racers);
  const give = (id: number, item: ItemId) => Object.assign(race['records'].get(id)!, { item: itemIndex(item) + 1, readyAt: 0, held: false });
  const run = (seconds: number) => {
    for (let i = 0; i < seconds * TICK_RATE; i++) race.step(++tick, racers);
  };
  const use = (id: number, item: ItemId, backward = false) => {
    give(id, item);
    Object.assign(racers[id], { fire: true, backward });
    run(TICK);
    racers[id].fire = false;
  };
  return { race, racers, use, run, now: () => tick };
}

describe('itens', () => {
  it('quem está na frente não ganha trovão nem guaraná, e o último não ganha esterco à toa', () => {
    const drawn = (late: number) => new Set(Array.from({ length: 200 }, (_, i) => ITEMS[drawItem(late, i / 200)].id));
    expect(drawn(0)).not.toContain('trovao');
    expect(drawn(0)).not.toContain('guarana');
    expect(drawn(1)).toContain('trovao');
    expect(drawn(1)).toContain('guarana');
  });

  it.each(['galinha', 'fardo', 'trovao', 'bombona'] as const)('%s faz o da frente rodar', (item) => {
    const { racers, use, run } = duel();
    use(1, item);
    run(2);
    expect(racers[1].body.spin).toBe(0);
    expect(racers[0].body.spin).toBeGreaterThan(0);
  });

  it('esterco fica atrás, e guaraná protege', () => {
    const { race, racers, use, run, now } = duel(4);
    racers[1].body.star = 600;
    use(0, 'esterco');
    expect(race.view(now())[5]).toHaveLength(1);
    const [, , x, , z] = race.view(now())[5][0];
    Object.assign(racers[1].body, { x, z });
    run(0.1);
    expect(racers[1].body.spin).toBe(0);
    expect(race.view(now())[5]).toHaveLength(0);
  });

  it('pimenta dá turbo, e depois de rodar ninguém pega você de novo na hora', () => {
    const { racers, use, run } = duel();
    use(1, 'pimenta');
    expect(racers[1].body.boost).toBeGreaterThan(60);
    use(1, 'trovao');
    racers[0].body.spin = 0;
    use(1, 'trovao');
    run(TICK);
    expect(racers[0].body.spin).toBe(0);
  });

  it('a caixa dá um item e some por uns segundos', () => {
    const { race, racers, run, now } = duel();
    const [box] = boxesOf(curral.id, track);
    Object.assign(racers[0].body, { x: box.x, y: box.y, z: box.z });
    run(TICK);
    const [, , , taken, rows] = race.view(now());
    expect(taken & 1).toBe(1);
    const [, , , item, rolling] = rows.find(([id]) => id === 0)!;
    expect(item).toBeGreaterThan(0);
    expect(rolling).toBe(1);
    Object.assign(racers[0].body, track.at(5));
    run(3.5);
    expect(race.view(now())[3]).toBe(0);
  });
});

describe('corrida', () => {
  it('conta volta só pra frente, e quem dá ré na linha não ganha nada', () => {
    const { race, racers, run, now } = duel();
    const drive = (from: number, to: number) => {
      for (let along = from; Math.abs(along - to) > 1; along += Math.sign(to - from)) {
        Object.assign(racers[0].body, track.at(along));
        run(TICK);
      }
    };
    const lapped = () => race.view(now())[4].find(([id]) => id === 0)![5];
    race['records'].get(0)!.gone = 60;
    drive(60, -10);
    drive(-10, 40);
    expect(lapped()).toBe(0);
    drive(40, track.length + 3);
    expect(lapped()).toBeGreaterThan(0);
  });

  it('ninguém sai antes da hora, e segura quem ainda está carregando', () => {
    const race = new Race(curral, track, 3, 0);
    race.enlist(0);
    expect(race.isHeld(60)).toBe(true);
    for (let tick = 1; tick < 10 * TICK_RATE; tick++) race.wait(tick);
    expect(race.isHeld(10 * TICK_RATE)).toBe(true);
    expect(race.isHeld(15 * TICK_RATE)).toBe(false);
  });

  it('sozinho: sete bots largam, todos completam e a próxima começa', () => {
    const session = createSoloRace(curral, { read: () => ({ input: IDLE_INPUT, pitch: 0 }) }, quiet, 0, 'normal');
    session.enter();
    const advance = (seconds: number) => {
      for (let i = 0; i < seconds * TICK_RATE; i++) session.advance(TICK + 1e-9);
    };
    advance(2);
    expect(session.race![0]).toBe(RACE_PHASE.grid);
    expect(session.others().every(({ speed }) => speed < 0.01)).toBe(true);
    const seen = new Set<number>();
    let done = 0;
    for (let i = 0; i < 220 && session.race![0] !== RACE_PHASE.over; i++) {
      advance(1);
      for (const [, , , item] of session.race![4]) seen.add(item);
      done = session.race![4].filter((row) => row[5] > 0).length;
    }
    expect(done).toBeGreaterThanOrEqual(6);
    expect(seen.size).toBeGreaterThan(4);
    expect(session.race![4].at(-1)![0]).toBe(0);
    advance(11);
    expect(session.race![0]).toBe(RACE_PHASE.grid);
    expect(session.race![4].every(([, lap]) => lap === 1)).toBe(true);
  }, 60000);

  it('viaja pela rede sem perder nada, e lixo é recusado', () => {
    const { race, use, now } = duel();
    use(1, 'fardo');
    const view = race.view(now());
    expect(isRaceView((decode(encode({ race: view })) as { race: unknown }).race)).toBe(true);
    expect((decode(encode({ race: view })) as { race: unknown }).race).toEqual(view);
    for (const bad of [[], [0, 0, 0, 0, [[1]], [], []], [0, 0, NaN, 0, [], [], []]]) expect(isRaceView(bad)).toBe(false);
  });

  it('kart só corre em pista, e os outros modos não passam nela', () => {
    expect(mapsFor('kart')).toBe(TRACKS);
    expect(mapsFor('mata-mata')).toBe(MAPS);
  });
});

describe('pilotar', () => {
  const fly = (input: Partial<PlayerInput>, seconds: number, start = 60) => {
    const { x, y, z, dx, dz } = track.at(start);
    const p = { ...createPlayer(x, y + DRIVE.kartSeat, z), ride: KART, heading: Math.atan2(-dx, -dz), grounded: true, vx: dx * 18, vz: dz * 18 };
    for (let i = 0; i < seconds * TICK_RATE; i++) stepPlayer(p, { ...IDLE_INPUT, ...input }, world, TICK);
    return p;
  };

  it('segurar a derrapagem e soltar dá turbo', () => {
    const p = fly({ forward: 1, right: 1, jump: true }, TICK);
    for (let i = 0; i < 1.1 * TICK_RATE; i++) stepPlayer(p, { ...IDLE_INPUT, forward: 1, right: -1, jump: true }, world, TICK);
    expect(p.drift).toBeGreaterThan(KART_RULES.charges[1][0]);
    stepPlayer(p, { ...IDLE_INPUT, forward: 1 }, world, TICK);
    expect(p.drift).toBe(0);
    expect(p.boost).toBeGreaterThan(30);
  });

  it('o volante entra aos poucos, e a curva solta a traseira sem precisar de botão', () => {
    const input = { ...IDLE_INPUT, forward: 1, right: 1 };
    const p = fly({ forward: 1 }, 0.2);
    const turned = () => {
      const before = p.heading;
      stepPlayer(p, input, world, TICK);
      return Math.abs(p.heading - before);
    };
    const first = turned();
    for (let i = 0; i < 20; i++) turned();
    expect(first).toBeLessThan(turned() * 0.3);
    expect(p.drift).toBe(0);
    expect(Math.abs(p.vx * Math.cos(p.heading) - p.vz * Math.sin(p.heading))).toBeGreaterThan(1.5);
  });

  it('o muro segura e a beirada freia', () => {
    const p = fly({ forward: 1, right: -1 }, 3);
    const { side } = track.locate(p.x, p.y, p.z);
    expect(Math.abs(side)).toBeLessThan(curral.track!.width / 2 + curral.track!.shoulder);
  });

  it('encostado no muro com o pé embaixo, desliza em vez de grudar', () => {
    const { x, y, z, dx, dz } = track.at(60, curral.track!.width / 2);
    const p = { ...createPlayer(x, y + DRIVE.kartSeat, z), ride: KART, heading: Math.atan2(-dx, -dz) - 1.2, grounded: true };
    for (let i = 0; i < 3 * TICK_RATE; i++) stepPlayer(p, { ...IDLE_INPUT, forward: 1 }, world, TICK);
    expect(Math.hypot(p.vx, p.vz)).toBeGreaterThan(8);
  });

  it('na largada ninguém anda', () => {
    const held = { ...world, held: true };
    const { x, y, z } = track.at(-5);
    const p = { ...createPlayer(x, y, z), ride: KART };
    for (let i = 0; i < 60; i++) stepPlayer(p, { ...IDLE_INPUT, forward: 1 }, held, TICK);
    expect(p.x).toBe(x);
  });
});
