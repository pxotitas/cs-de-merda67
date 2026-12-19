import type { Piece } from '../pieces';
import { seeded } from '../pieces/geometry';
import { block, plan } from './build';

const CELL = 4;
const COLUMNS = 19;
const ROWS = 9;
const HEIGHT = 3.4;
const THICK = 0.3;
const X = (COLUMNS * CELL) / 2;
const Z = ROWS * CELL + 6;
/** Sorteio que deixa salão, corredor e beco na medida. O teste confere se tudo se liga. */
const SEED = 36;
const LAMP_STEP = 4;

/** De cada quina sai no máximo uma parede, então nunca fecha um pedaço. As que faltam viram salão. */
function walls(): Piece[] {
  const random = seeded(SEED);
  const left = (column: number) => -X + column * CELL;
  const pieces: Piece[] = [];
  for (let row = 1; row <= ROWS; row++) {
    for (let column = 1; column < COLUMNS; column++) {
      const roll = random();
      const z = row * CELL;
      if (roll < 0.3) continue;
      if (roll < 0.36) pieces.push(block([left(column), 0, z], [0.8, HEIGHT, 0.8], 'wallpaper', 0));
      else if (roll < 0.68) pieces.push(block([left(column), 0, z - CELL / 2], [THICK, HEIGHT, CELL + THICK], 'wallpaper', 0));
      else if (column < COLUMNS - 1) pieces.push(block([left(column) + CELL / 2, 0, z], [CELL + THICK, HEIGHT, THICK], 'wallpaper', 0));
    }
  }
  return pieces;
}

/** Luz de escritório. Algumas queimaram. */
function lamps(): Piece[] {
  const random = seeded(SEED, 2);
  const pieces: Piece[] = [];
  for (let x = -X + 2; x < X; x += LAMP_STEP) {
    for (let z = 2; z < Z; z += LAMP_STEP) if (random() > 0.3) pieces.push({ kind: 'floor', at: [x, HEIGHT + 0.07, z], size: [1.9, 1.1], material: 'lamp_panel' });
  }
  return pieces;
}

export const backrooms = plan({
  id: 'backrooms',
  name: 'backrooms',
  about: 'carpete molhado, luz zumbindo e uns quadros esquisitos. melhor não mexer neles.',
  half: [X, Z],
  ground: 'carpet',
  wall: { material: 'wallpaper', height: HEIGHT },
  air: { horizon: '#968650', zenith: '#968650', sun: '#fff0b0', sunPower: 0.4, ambient: '#fff6d2', bounce: '#efe0aa', fog: [6, 40], boost: 1.2 },
  indoor: true,
  buzzing: true,
  blue: [
    ...walls(),
    ...lamps(),
    { kind: 'chair', at: [-10, 0, 14], turn: 2 },
    { kind: 'chair', at: [14.4, 0, 22], turn: 1 },
    { kind: 'table', at: [5.8, 0, 14] },
    { kind: 'prop', model: 'sofa', at: [-21.6, 0, 18], turn: 3 },
    { kind: 'prop', model: 'privada', at: [21.6, 0, 6] },
    { kind: 'prop', model: 'cone', at: [2, 0, 6] },
    { kind: 'barrel', at: [-16, 0, 26.2] },
    { kind: 'pot', at: [10.6, 0, 14] },
  ],
  center: [block([0, HEIGHT, 0], [X * 2 + 3, 0.3, Z * 2 + 3], 'ceiling_tile', 0)],
  snacks: [
    { kind: 'guaraná', at: [-14, 0, 14] },
    { kind: 'sanduíche', at: [18, 0, 18] },
    { kind: 'guaraná', at: [33, 0, 37.5] },
    { kind: 'sanduíche', at: [-28, 0, 12.5] },
  ],
});
