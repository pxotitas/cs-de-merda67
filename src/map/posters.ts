import { seeded } from '../pieces/geometry';
import type { Picture } from '../pieces/picture';
import { POSTERS } from '../render/materials';
import type { GameMap } from './types';

const POSTER_COUNT = 12;
export const POSTER_SIZE = 1.4;
/** Largura da madeira que aparece de cada lado da imagem. */
const FRAME = 0.1;

/** Sorteia em quais paredes os quadros aparecem. Mesma semente, mesmos lugares, no host e em quem desenha. */
export function pickPosters(map: GameMap, seed: number): Picture[] {
  const random = seeded(seed, map.posterSpots.length);
  const first = Math.floor(random() * POSTERS.length);
  return map.posterSpots
    .map((spot) => ({ spot, order: random() }))
    .sort((a, b) => a.order - b.order)
    .slice(0, POSTER_COUNT)
    .map(({ spot }, i) => ({
      ...spot,
      kind: 'picture',
      size: [POSTER_SIZE, POSTER_SIZE],
      image: POSTERS[(i + first) % POSTERS.length],
    }));
}

/** O meio da imagem, e pra que lado ela olha. */
export function faceOf({ at: [x, y, z], turn = 0, size }: Picture): { x: number; y: number; z: number; nx: number; nz: number } {
  const angle = (turn * Math.PI) / 2;
  return { x, y: y + FRAME + size[1] / 2, z, nx: -Math.sin(angle), nz: -Math.cos(angle) };
}
