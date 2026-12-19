import { collidersOf, type Piece } from '../pieces';
import type { SitSpot } from '../sim/types';
import { boundsOf, breakablesOf } from './breaks';
import type { GameMap } from './types';

/** Altura do assento, e onde fica o quadril: perto do encosto, com o joelho passando da beirada. Na peça sem giro, a frente é -z. */
const SEATS = {
  chair: { height: 0.49, hip: -0.14 },
  bench: { height: 0.5, hip: -0.16 },
  sofa: { height: 0.47, hip: -0.2 },
  privada: { height: 0.52, hip: -0.22 },
};
/** Um assento a cada tanto, no comprimento da peça. */
const SPACING = 0.9;
const MOST = 3;

function seatOf(piece: Piece): (typeof SEATS)[keyof typeof SEATS] | null {
  if (piece.kind === 'chair' || piece.kind === 'bench') return SEATS[piece.kind];
  return piece.kind === 'prop' && (piece.model === 'sofa' || piece.model === 'privada') ? SEATS[piece.model] : null;
}

/** Onde dá pra sentar: cadeira, banco, sofá e privada, com mais de um lugar nas peças compridas. A ordem é a que a rede e a previsão usam. */
export function sitSpotsOf(map: GameMap): SitSpot[] {
  const breakable = breakablesOf(map);
  return map.pieces.flatMap((piece): SitSpot[] => {
    const seat = seatOf(piece);
    if (!seat) return [];
    const { minX, maxX } = boundsOf(collidersOf({ ...piece, turn: 0 }));
    const count = Math.max(1, Math.min(MOST, Math.floor((maxX - minX) / SPACING)));
    const [x, base, z] = piece.at;
    const yaw = ((piece.turn ?? 0) * Math.PI) / 2;
    return Array.from({ length: count }, (_, i) => {
      const along = (i - (count - 1) / 2) * SPACING;
      return {
        x: x + along * Math.cos(yaw) + seat.hip * Math.sin(yaw),
        z: z - along * Math.sin(yaw) + seat.hip * Math.cos(yaw),
        y: base + seat.height,
        base,
        yaw,
        gone: false,
        piece: breakable.indexOf(piece),
      };
    });
  });
}
