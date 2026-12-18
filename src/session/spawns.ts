import type { GameMap, Spawn, Team } from '../map/types';
import type { PlayerState } from '../sim/types';

/** O spawn do time mais longe de quem já está em pé por perto. */
export function pickSpawn(map: GameMap, team: Team, players: readonly PlayerState[]): Spawn {
  const spawns = map.spawns.filter((spawn) => spawn.team === team);
  const room = (spawn: Spawn) => Math.min(Infinity, ...players.map((p) => Math.hypot(p.x - spawn.x, p.z - spawn.z)));
  return spawns.reduce((best, spawn) => (room(spawn) > room(best) + 0.01 ? spawn : best));
}
