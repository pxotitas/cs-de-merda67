import { hideoutsOf } from '../map/hideouts';
import type { GameMap, Spawn, Team } from '../map/types';
import { isFree } from '../sim/collision';
import { PLAYER } from '../sim/config';
import { traceWorld } from '../sim/hitscan';
import type { PlayerState, World } from '../sim/types';

const apart = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);

/** Os lugares sem carro em cima. Carro anda, então quem está livre muda durante a partida. */
function clearOf(spawns: readonly Spawn[], parked: World['parked']): readonly Spawn[] {
  const clear = spawns.filter(({ x, y, z }) => isFree(parked ?? [], x, y, z, PLAYER.height));
  return clear.length ? clear : spawns;
}

/** O começo do round: o time nasce junto, cada um no lugar mais longe de quem já está em pé por perto. */
export function pickSpawn(map: GameMap, team: Team, players: readonly PlayerState[], parked?: World['parked']): Spawn {
  const spawns = clearOf(map.spawns.filter((spawn) => spawn.team === team), parked);
  const room = (spawn: Spawn) => Math.min(Infinity, ...players.map((p) => apart(p, spawn)));
  return spawns.reduce((best, spawn) => (room(spawn) > room(best) + 0.01 ? spawn : best));
}

export interface Scene {
  world: World;
  enemies: readonly PlayerState[];
  friends: readonly PlayerState[];
  /** Onde se renasceu há pouco, do time que for. */
  recent: readonly Spawn[];
  /** Vale o mapa todo, ou só a metade do time. */
  wholeMap: boolean;
  random: () => number;
}

/** Mais longe que isto, tanto faz: senão o melhor lugar seria sempre o mesmo. */
const FAR = 22;
const CROWDED = 1.5;
const SEEN = 30;
const USED = 14;
/** Sorteia entre os melhores, pra ninguém adivinhar onde vem o próximo. */
const CHOICES = 4;
const EYE = PLAYER.height - PLAYER.eyeBelowTop;

function sees(world: World, from: PlayerState, spawn: Spawn): boolean {
  const [dx, dy, dz] = [spawn.x - from.x, spawn.y - from.y, spawn.z - from.z];
  const length = Math.hypot(dx, dy, dz) || 1;
  const ray = { x: from.x, y: from.y + EYE, z: from.z, dx: dx / length, dy: dy / length, dz: dz / length };
  return traceWorld(world, ray, length, { sight: true }) >= length - 0.5;
}

/** Renascer no meio da partida: longe de inimigo, fora da vista dele e num lugar diferente do último. */
export function pickRespawn(map: GameMap, team: Team, { world, enemies, friends, recent, wholeMap, random }: Scene): Spawn {
  const hideouts = hideoutsOf(map).filter((spawn) => wholeMap || spawn.team === team);
  const options = clearOf([...map.spawns.filter((spawn) => spawn.team === team), ...hideouts], world.parked);
  const taken = [...enemies, ...friends];
  const score = (spawn: Spawn) =>
    Math.min(FAR, ...enemies.map((enemy) => apart(enemy, spawn))) -
    (enemies.some((enemy) => sees(world, enemy, spawn)) ? SEEN : 0) -
    (recent.some((used) => apart(used, spawn) < CROWDED) ? USED : 0) -
    (taken.some((one) => apart(one, spawn) < CROWDED) ? SEEN * 2 : 0);
  const best = options.map((spawn) => ({ spawn, score: score(spawn) })).sort((a, b) => b.score - a.score);
  const close = best.filter((one) => one.score >= best[0].score - 4).slice(0, CHOICES);
  return close[Math.floor(random() * close.length)].spawn;
}
