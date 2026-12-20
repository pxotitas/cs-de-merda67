import { isFree } from '../sim/collision';
import { PLAYER } from '../sim/config';
import { isRiding } from '../sim/drive';
import type { PlayerState, World } from '../sim/types';
import type { Point } from './blast';

/** Onde tentar caber em volta da porta: no lugar, um passo pro lado, e dois. */
const ASIDE = [0, 0.45, -0.45, 0.9, -0.9];
/** Do chão até o teto, porque a porta pode ter batido em qualquer altura. */
const DOWN = [-0.05, 0.4, 1, 1.5, PLAYER.height + 0.1];

/** Leva a pessoa pra onde a porta caiu. Devolve false se ela não cabe lá, ou se está num carro. */
export function warp({ solid, surf }: World, body: PlayerState, at: Point): boolean {
  if (isRiding(body)) return false;
  const walls = [...solid, ...surf];
  for (const reach of ASIDE) {
    for (const [dx, dz] of reach === 0 ? [[0, 0]] : [[reach, 0], [0, reach], [reach, reach], [reach, -reach]]) {
      for (const drop of DOWN) {
        const spot = { x: at.x + dx, y: at.y - drop, z: at.z + dz };
        if (!isFree(walls, spot.x, spot.y, spot.z, PLAYER.height)) continue;
        Object.assign(body, { ...spot, vx: 0, vy: 0, vz: 0, grounded: false, sitting: -1 });
        return true;
      }
    }
  }
  return false;
}
