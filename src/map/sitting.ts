import { collidersOf, type Piece } from '../pieces';
import type { SitSpot } from '../sim/types';
import { boundsOf, breakablesOf } from './breaks';
import type { GameMap } from './types';

/** Altura do assento acima do chão da peça. */
const SEAT_HEIGHT = { chair: 0.49, bench: 0.5, sofa: 0.71, privada: 0.47 };
/** Um assento a cada tanto, no comprimento da peça. */
const SPACING = 0.9;
const MOST = 3;

function kindOf(piece: Piece): keyof typeof SEAT_HEIGHT | null {
  if (piece.kind === 'chair' || piece.kind === 'bench') return piece.kind;
  return piece.kind === 'prop' && (piece.model === 'sofa' || piece.model === 'privada') ? piece.model : null;
}

/** Onde dá pra sentar: cadeira, banco, sofá e privada, com mais de um lugar nas peças compridas. A ordem é a que a rede e a previsão usam. */
export function sitSpotsOf(map: GameMap): SitSpot[] {
  const breakable = breakablesOf(map);
  return map.pieces.flatMap((piece): SitSpot[] => {
    const kind = kindOf(piece);
    if (!kind) return [];
    const box = boundsOf(collidersOf(piece));
    const alongX = box.maxX - box.minX >= box.maxZ - box.minZ;
    const length = alongX ? box.maxX - box.minX : box.maxZ - box.minZ;
    const count = Math.max(1, Math.min(MOST, Math.floor(length / SPACING)));
    const centerX = (box.minX + box.maxX) / 2;
    const centerZ = (box.minZ + box.maxZ) / 2;
    return Array.from({ length: count }, (_, i) => {
      const shift = (i - (count - 1) / 2) * SPACING;
      return { x: centerX + (alongX ? shift : 0), z: centerZ + (alongX ? 0 : shift), y: box.minY + SEAT_HEIGHT[kind], base: box.minY, gone: false, piece: breakable.indexOf(piece) };
    });
  });
}