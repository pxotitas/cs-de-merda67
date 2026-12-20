import { describe, expect, it } from 'vitest';
import { History } from '../src/combat/history';
import { Nextbot, NEXTBOT_STATE } from '../src/combat/nextbot';
import { Referee, type Fighter } from '../src/combat/referee';
import { MAPS } from '../src/map';
import { backrooms } from '../src/map/backrooms';
import { construcao } from '../src/map/construcao';
import { faceOf, pickPosters, POSTER_SIZE } from '../src/map/posters';
import type { GameMap } from '../src/map/types';
import { createWorld } from '../src/map/world';
import { createCombat } from '../src/sim/combat';
import { HostSession } from '../src/session/hostSession';
import type { SessionHooks } from '../src/session/session';
import { PLAYER, TICK, TICK_RATE } from '../src/sim/config';
import { traceWorld } from '../src/sim/hitscan';
import { createPlayer } from '../src/sim/player';
import { IDLE_INPUT } from '../src/sim/types';
import { DEFAULT_LOADOUT } from '../src/sim/weapons';

const SEED = 9;

function summon(map: GameMap, poster = 0) {
  const world = createWorld(map);
  const referee = new Referee(world);
  const nextbot = new Nextbot(map, world, SEED);
  const face = faceOf(pickPosters(map, SEED)[poster]);
  const ray = { x: face.x + face.nx * 3, y: face.y, z: face.z + face.nz * 3, dx: -face.nx, dy: 0, dz: -face.nz };
  const victim: Fighter = { id: 1, team: 'blue', combat: createCombat(DEFAULT_LOADOUT), history: new History(), body: createPlayer(ray.x, face.y - 1.5, ray.z), shieldUntil: 0 };
  let tick = 1;
  const run = (seconds: number, stop: () => boolean = () => false) => {
    for (let i = 0; i < seconds * TICK_RATE && !stop(); i++) nextbot.step(++tick, [victim], referee);
  };
  return { world, nextbot, face, ray, victim, run, now: () => tick };
}

it('todo mapa de tiro com parede tem quadro pra atirar', () => {
  for (const map of MAPS) expect(pickPosters(map, SEED).length, map.name).toBeGreaterThan(0);
});

describe('nextbot', () => {
  it('só sai do quadro em que o tiro pegou', () => {
    const { nextbot, ray, now } = summon(backrooms, 3);
    nextbot.shoot({ ...ray, y: ray.y + POSTER_SIZE }, 3, 20, 1, now());
    nextbot.shoot(ray, 1, 20, 1, now());
    nextbot.shoot({ ...ray, dx: -ray.dx, dz: -ray.dz }, 50, 20, 1, now());
    expect(nextbot.view(now())).toBeNull();
    nextbot.shoot(ray, 3, 20, 1, now());
    expect(nextbot.view(now())!.slice(3)).toEqual([3, NEXTBOT_STATE.leaving]);
  });

  it('dá um tempo pra correr e depois pega quem ficou parado', () => {
    const { nextbot, ray, victim, run, now } = summon(backrooms);
    nextbot.shoot(ray, 3, 20, 1, now());
    run(1);
    expect(victim.combat.health).toBeGreaterThan(0);
    run(5, () => victim.combat.health === 0);
    expect(victim.combat.health).toBe(0);
  });

  it('dá a volta na parede atrás de quem fugiu', () => {
    const { world, nextbot, ray, victim, run, now } = summon(backrooms);
    nextbot.shoot(ray, 3, 20, 1, now());
    // Foge sempre pro lado com mais espaço, e vira a esquina quando o corredor acaba.
    const body = victim.body!;
    let angle = 0;
    const room = (turn: number) => traceWorld(world, { x: body.x, y: 1, z: body.z, dx: Math.cos(turn), dy: 0, dz: Math.sin(turn) }, 30);
    const flee = () => {
      if (room(angle) < 1.2) angle = [1, 2, 3, 4].map((quarter) => angle + (quarter * Math.PI) / 2).sort((a, b) => room(b) - room(a))[0];
      body.x += (Math.cos(angle) * 5) / TICK_RATE;
      body.z += (Math.sin(angle) * 5) / TICK_RATE;
      return false;
    };
    run(7, flee);
    expect(victim.combat.health).toBeGreaterThan(0);
    run(16, () => victim.combat.health === 0);
    expect(victim.combat.health).toBe(0);
  });

  it('aguenta bala, mas não pra sempre, e depois dá pra soltar de novo', () => {
    const { nextbot, ray, now } = summon(backrooms);
    nextbot.shoot(ray, 3, 20, 1, now());
    const [x, y, z] = nextbot.view(now())!;
    const aim = { x, y: y + 1, z: z + 3, dx: 0, dy: 0, dz: -1 };
    expect(nextbot.shoot(aim, 9, 400, 1, now())).toBeNull();
    expect(nextbot.shoot(aim, 9, 400, 1, now())).not.toBeNull();
    expect(nextbot.view(now())).toBeNull();
    nextbot.shoot(ray, 3, 20, 1, now());
    expect(nextbot.view(now())).not.toBeNull();
  });

  it('cansa e volta pro quadro', () => {
    const { nextbot, ray, victim, run, now } = summon(backrooms);
    nextbot.shoot(ray, 3, 20, 1, now());
    victim.combat.health = 0;
    run(33);
    expect(nextbot.view(now())).toBeNull();
  });
});

it.each([[construcao, true], [backrooms, false]] as const)('na partida: um tiro de verdade no quadro só solta ele no gm_construção (%#)', (map, haunted) => {
  const quiet: SessionHooks = { onRespawn() {}, onStep() {}, onBlast() {}, onHurt() {}, onHit() {}, onKill() {}, onShot() {} };
  const local = { input: { ...IDLE_INPUT }, pitch: 0 };
  const session = new HostSession(map, SEED, { name: 'eu', character: 0 }, { read: () => local }, quiet, undefined, true);
  session.enter();
  const face = faceOf(pickPosters(map, SEED)[0]);
  const run = (ticks: number) => {
    for (let i = 0; i < ticks; i++) session.advance(TICK + 1e-9);
  };
  run(60);
  const eye = PLAYER.height - PLAYER.eyeBelowTop;
  const place = { x: face.x + face.nx * 2, y: 0, z: face.z + face.nz * 2 };
  Object.assign(session.player, place);
  local.input.yaw = Math.atan2(face.nx, face.nz);
  local.pitch = Math.atan2(face.y - eye, 2);
  expect(session.nextbot).toBeNull();
  local.input.fire = true;
  run(4);
  expect(session.nextbot?.[3]).toBe(haunted ? 0 : undefined);
});
