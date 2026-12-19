import { describe, expect, it } from 'vitest';
import { BOT_KITS, lobPitch } from '../src/bots/arms';
import { trianglesOf } from '../src/bots/geometry';
import { Navigator } from '../src/bots/navigator';
import { buildNavData } from '../src/bots/navmesh';
import { isHidden, spot } from '../src/bots/senses';
import type { BotLevel } from '../src/bots/skills';
import { Squad } from '../src/bots/squad';
import { MAPS } from '../src/map';
import { torres } from '../src/map/torres';
import type { GameMap } from '../src/map/types';
import { vila } from '../src/map/vila';
import { createWorld } from '../src/map/world';
import { box } from '../src/pieces/geometry';
import { HostSession } from '../src/session/hostSession';
import type { SessionHooks } from '../src/session/session';
import { TICK } from '../src/sim/config';
import { createPlayer } from '../src/sim/player';
import { IDLE_INPUT, type PlayerState } from '../src/sim/types';
import { splitColliders } from '../src/sim/world';

function navigatorOf(map: GameMap): Navigator {
  const world = createWorld(map);
  const { x, y, z } = map.spawns[0];
  // Passa pela mesma cópia que sai do worker.
  return new Navigator(structuredClone(buildNavData(trianglesOf([...world.solid, ...world.surf, ...(world.parked ?? [])], map.halfSize), [x, y, z])));
}

const person = (x: number, y: number, z: number): PlayerState => ({ ...createPlayer(x, y, z), grounded: true });

/** Um jogador parado contra os bots. */
function fight(map: GameMap, level: BotLevel, bots = 4) {
  const shooters: number[] = [];
  const hooks: SessionHooks = { onRespawn() {}, onStep() {}, onBlast() {}, onHurt() {}, onHit() {}, onKill() {}, onShot: ({ shooter }) => void shooters.push(shooter) };
  const squad = new Squad(() => level, () => {});
  const host = new HostSession(map, 1, { name: 'você', character: 0 }, { read: () => ({ input: IDLE_INPUT, pitch: 0 }) }, squad.listen(hooks), undefined, true);
  for (let i = 0; i < bots; i++) host.addDummy(`bot ${i}`, 'red', 0, squad.brain(i), BOT_KITS[i]);
  squad.navigator = navigatorOf(map);
  host.enter();
  const run = (seconds: number, each?: () => void) => {
    for (let i = 0; i < seconds / TICK; i++) {
      host.advance(TICK + 1e-9);
      each?.();
    }
  };
  return { host, shooters, run, seat: (id: number) => host['seats'].get(id)! };
}

describe('caminho dos bots', () => {
  it.each(MAPS.map((map) => [map.name, map] as const))('%s: de qualquer spawn chega no do inimigo', (_, map) => {
    const navigator = navigatorOf(map);
    expect(navigator.spots.length).toBeGreaterThan(200);
    const [blue, red] = (['blue', 'red'] as const).map((team) => map.spawns.filter((spawn) => spawn.team === team));
    blue.forEach((from, i) => {
      const end = navigator.route(from, red[i]).at(-1)!;
      expect(Math.hypot(end.x - red[i].x, end.z - red[i].z)).toBeLessThan(1);
    });
  }, 20000);
});

describe('olhos dos bots', () => {
  const open = splitColliders([]);
  const me = person(0, 0, 0);

  it('vê na frente, e não vê de costas, longe demais nem atrás da parede', () => {
    expect(spot(open, me, 0, person(0, 0, -10), 40, [])).toBe('chest');
    expect(spot(open, me, Math.PI, person(0, 0, -10), 40, [])).toBeNull();
    expect(spot(open, me, 0, person(0, 0, -50), 40, [])).toBeNull();
    expect(spot(splitColliders([box(4, 3, 0.2, 0, 0, -5)]), me, 0, person(0, 0, -10), 40, [])).toBeNull();
  });

  it('atrás do muro baixo só aparece a cabeça, e fumaça tapa tudo', () => {
    expect(spot(splitColliders([box(4, 1.35, 0.2, 0, 0, -9)]), me, 0, person(0, 0, -10), 40, [])).toBe('head');
    expect(spot(open, me, 0, person(0, 0, -10), 40, [{ x: 0, y: 0, z: -5 }])).toBeNull();
  });

  it('sabe qual canto esconde', () => {
    const wall = splitColliders([box(4, 3, 0.2, 0, 0, -5)]);
    const eyes = { x: 0, y: 1.6, z: 0 };
    expect(isHidden(wall, { x: 0, y: 0, z: -6 }, eyes)).toBe(true);
    expect(isHidden(wall, { x: 5, y: 0, z: -6 }, eyes)).toBe(false);
  });

  it('a granada sai no ângulo que cai no alvo', () => {
    const spec = { speed: 17, gravity: 15 } as Parameters<typeof lobPitch>[0];
    const pitch = lobPitch(spec, 12, 0)!;
    const flight = (2 * spec.speed * Math.sin(pitch)) / spec.gravity;
    expect(spec.speed * Math.cos(pitch) * flight).toBeCloseTo(12);
    expect(lobPitch(spec, 60, 0)).toBeNull();
  });
});

describe('bots na partida', () => {
  it('acham e matam quem fica parado', () => {
    const { host, shooters, run } = fight(vila, 'normal');
    // Ele renasce escondido e não faz barulho, então a ronda pode demorar pra passar lá.
    for (let minute = 0; minute < 4 && (shooters.length <= 10 || host.members[0].deaths === 0); minute++) run(60);
    expect(shooters.length).toBeGreaterThan(10);
    expect(host.members[0].deaths).toBeGreaterThan(0);
  }, 60000);

  it('no mapa suspenso ninguém cai', () => {
    const { seat, run } = fight(torres, 'difícil');
    let lowest = 0;
    run(60, () => [1, 2, 3, 4].forEach((id) => (lowest = Math.min(lowest, seat(id).state!.y))));
    expect(lowest).toBeGreaterThan(-3);
  }, 30000);

  it('ferido foge de quem viu, come e volta inteiro', () => {
    const { host, seat, run } = fight(vila, 'normal', 1);
    const player = seat(0);
    const bot = seat(1);
    Object.assign(player.state!, { x: 0, y: 0, z: 6 });
    Object.assign(bot.state!, { x: 0, y: 0, z: -2 });
    run(0.5);
    bot.combat.health = 25;
    let hidden = false;
    let healed = false;
    run(12, () => {
      player.combat.health = 100;
      const eyes = { x: player.state!.x, y: player.state!.y + 1.6, z: player.state!.z };
      hidden ||= isHidden(host.world, bot.state!, eyes);
      healed ||= bot.combat.health > 25;
    });
    expect([hidden, healed]).toEqual([true, true]);
  }, 30000);

  it('parado é só treino: nunca atira', () => {
    const { shooters, run } = fight(vila, 'parado');
    run(20);
    expect(shooters).toEqual([]);
  }, 30000);
});
