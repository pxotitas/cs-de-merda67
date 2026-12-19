import { collidersOf, type Piece } from '../pieces';
import { CABINS } from '../sim/cabin';
import { NO_DRIVER, type Car } from '../sim/cars';
import { boundsOf, isDrivable } from './breaks';
import type { GameMap } from './types';

/** As peças que viram carro de verdade, na ordem de World.cars. */
export const carPiecesOf = (map: GameMap): Extract<Piece, { kind: 'car' }>[] => map.pieces.filter(isDrivable);

/** Os carros na vaga em que o mapa deixou. */
export function carsOf(map: GameMap): Car[] {
  return carPiecesOf(map).map((piece) => {
    const [x, y, z] = piece.at;
    const { minY, maxY } = boundsOf(collidersOf(piece));
    return { x, y, z, yaw: ((piece.turn ?? 0) * Math.PI) / 2, driver: NO_DRIVER, height: maxY - minY, cabin: CABINS[piece.model ?? 'sedan'], taken: 0, damage: 0 };
  });
}
