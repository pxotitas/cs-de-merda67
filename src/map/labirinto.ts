import type { Piece } from '../pieces';
import { seeded } from '../pieces/geometry';
import { AIR, at, plan, ring } from './build';

const CELL = 3.6;
const COLUMNS = 20;
const ROWS = 8;
const HEIGHT = 2.3;
const X = (COLUMNS * CELL) / 2;
const Z = ROWS * CELL + 6;
/** Só um sorteio destes deixa o labirinto inteiro ligado. O teste confere. */
const SEED = 5;

/** Labirinto por árvore: de cada canto sai uma cerca só, então nunca fecha um pedaço. Depois abre atalhos. */
function hedges(): Piece[] {
  const random = seeded(SEED);
  const pieces: Piece[] = [];
  const left = (column: number) => -X + column * CELL;
  for (let row = 1; row <= ROWS; row++) {
    for (let column = 1; column < COLUMNS; column++) {
      const roll = random();
      const z = row * CELL;
      if (roll < 0.22) continue;
      if (roll < 0.62) pieces.push({ kind: 'hedge', at: [left(column), 0, z - CELL / 2], turn: 1, length: CELL, height: HEIGHT });
      else if (column < COLUMNS - 1) pieces.push({ kind: 'hedge', at: [left(column) + CELL / 2, 0, z], length: CELL, height: HEIGHT });
    }
  }
  return pieces;
}

export const labirinto = plan({
  id: 'labirinto',
  name: 'labirinto',
  about: 'cerca viva alta e curva cega. o radar é seu melhor amigo.',
  half: [X, Z],
  ground: 'grass_top',
  wall: { material: 'stone_bricks_mossy', height: 4 },
  air: AIR.limpo,
  blue: [
    ...hedges(),
    ...at('lamp', [-X + 1, CELL * 2], [X - 1, CELL * 4], [-3.6, Z - 5], [3.6, Z - 5]),
    ...at('barrel', [-X + 1.2, CELL * 5.5], [X - 1.2, CELL * 1.5], [CELL * 1.5, CELL * 3.5], [-CELL * 2.5, CELL * 1.5]),
    { kind: 'bench', at: [8, 0, Z - 2], turn: 0 },
    { kind: 'plants', at: [0, 0, 14], area: [64, 26], count: 44, material: 'mushroom_red' },
  ],
  center: [{ kind: 'fountain', at: [0, 0, 0] }],
  snacks: [
    { kind: 'abóbora', at: [CELL * 3.5, 0, CELL * 2.5] },
    { kind: 'maçã', at: [-CELL * 4.5, 0, CELL * 3.5] },
    { kind: 'maçã', at: [25, 0, 22.3] },
    { kind: 'maçã', at: [-25, 0, 22.3] },
  ],
  scenery: [
    ...ring(34, 56, 50, (spot, i): Piece => ({ kind: 'tree', at: spot, height: 8 + ((i * 5) % 4), simple: true })),
    ...ring(10, 104, 96, (spot, i): Piece => ({ kind: 'hill', at: spot, size: [52, 14 + ((i * 5) % 4) * 5, 44] })),
  ],
});
