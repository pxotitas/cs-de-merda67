import type { Point } from '../combat/blast';
import { hideoutsOf } from '../map/hideouts';
import type { GameMap } from '../map/types';
import type { PlayerState, World } from '../sim/types';
import { BOTS } from './config';
import type { Navigator } from './navigator';
import { flatGap, isHidden } from './senses';

const pick = <T>(list: readonly T[]): T | undefined => list[Math.floor(Math.random() * list.length)];

/** Um canto por perto onde quem está em `threat` não enxerga. */
export function findCover(navigator: Navigator, world: World, body: PlayerState, threat: Point): Point | null {
  const eyes = { x: threat.x, y: threat.y + 1.6, z: threat.z };
  const away = flatGap(body, threat);
  return (
    navigator.spots
      .map((spot) => ({ spot, gap: flatGap(body, spot) + Math.abs(spot.y - body.y) * 2 }))
      .filter(({ spot, gap }) => gap < BOTS.coverReach && gap > 1 && flatGap(spot, threat) > Math.min(5, away))
      // Passar na frente do inimigo pra se esconder não adianta.
      .map(({ spot, gap }) => ({ spot, cost: gap + Math.max(0, away - flatGap(spot, threat)) * 1.5 }))
      .sort((a, b) => a.cost - b.cost)
      .slice(0, BOTS.coverTries)
      .find(({ spot }) => isHidden(world, spot, eyes))?.spot ?? null
  );
}

/** Um lugar em volta do alvo, pra cercar em vez de ir em fila. */
export function findFlank(navigator: Navigator, body: PlayerState, target: Point): Point | null {
  const ring = navigator.spots.filter((spot) => {
    const gap = flatGap(spot, target);
    return gap > 6 && gap < 15 && Math.abs(spot.y - target.y) < 4;
  });
  return pick(ring.filter((spot) => flatGap(spot, body) < 30)) ?? pick(ring) ?? null;
}

/** Ronda: confere um dos cantos onde se renasce, ou anda à toa, pra não virar rota decorada. */
export function findBeat(navigator: Navigator, body: PlayerState, map: GameMap): Point | null {
  const away = (spot: Point) => flatGap(spot, body) > 8;
  const corner = Math.random() < BOTS.checksCorner ? pick(hideoutsOf(map).filter(away)) : undefined;
  return corner ?? pick(navigator.spots.filter(away)) ?? pick(navigator.spots) ?? null;
}

/** A comida mais perto que ainda não foi comida. */
export function findSnack(map: GameMap, body: PlayerState, taken: number): Point | null {
  const [nearest] = map.snacks
    .filter((_, i) => (taken & (1 << i)) === 0)
    .map(({ at: [x, y, z] }) => ({ x, y, z }))
    .sort((a, b) => flatGap(a, body) - flatGap(b, body));
  return nearest && flatGap(nearest, body) < BOTS.coverReach * 1.5 ? nearest : null;
}
