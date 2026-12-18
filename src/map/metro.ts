import type { Piece } from '../pieces';
import { AIR, at, block, crates, plan } from './build';

const X = 17;
const Z = 34;
const CEILING = 5.4;

export const metro = plan({
  id: 'metro',
  name: 'metrô',
  about: 'estação fechada. atravesse os vagões ou segure a plataforma.',
  half: [X, Z],
  ground: 'asphalt',
  wall: { material: 'tile', height: CEILING },
  air: { ...AIR.cidade, ambient: '#f1f4ff', fog: [40, 110], boost: 1.7 },
  indoor: true,
  blue: [
    block([0, CEILING, Z / 2], [2 * X + 2, 0.5, Z + 1], 'stone'),
    { kind: 'floor', at: [0, 0, Z / 2], size: [8, Z], material: 'stone' },
    { kind: 'train', at: [8.4, 0, 12.4], length: 12 },
    { kind: 'train', at: [-8.4, 0, 8], length: 14 },
    // Trilhos.
    ...[6.9, 9.9, -6.9, -9.9].map((x): Piece => ({ kind: 'floor', at: [x, 0, Z / 2], size: [0.2, Z], material: 'gun_metal' })),
    ...[5, 13, 21].flatMap((z) => [-3.6, 3.6].map((x): Piece => ({ kind: 'column', at: [x, 0, z], height: CEILING, material: 'plaster' }))),
    ...at('lamp', [0, 9], [0, 17.6], [14.6, 22], [-14.6, 22], [14.6, 6], [-14.6, 18]),
    { kind: 'bench', at: [0.2, 0, 13], turn: 1 },
    { kind: 'bench', at: [-0.2, 0, 5], turn: 3 },
    // Mezanino com escada dos dois lados.
    block([0, 2.5, 25.2], [9, 0.25, 4], 'stone'),
    ...[-4.2, 4.2].map((x) => block([x, 0, 26.9], [0.4, 2.5, 0.4], 'stone')),
    { kind: 'stairs', at: [6.2, 0, 25.2], turn: 1, size: [2.4, 2.75, 3.4], material: 'stone' },
    { kind: 'stairs', at: [-6.2, 0, 25.2], turn: 3, size: [2.4, 2.75, 3.4], material: 'stone' },
    { kind: 'sandbags', at: [0, 2.75, 23.7], length: 2.5 },
    ...crates([13.8, 15, 1.3], [14.6, 11.4], [-13.4, 26, 1.2], [-14, 4.4, 1.3], [-14, 4.4, 0.9, 1.3], [0, 21, 1.1]),
    ...at('barrel', [13.6, 2.4], [-12.8, 14.6], [12.6, 27.4], [1.4, 20.8]),
  ],
  snacks: [
    { kind: 'sanduíche', at: [0, 2.75, 25.6] },
    { kind: 'café', at: [8.4, 0.3, 12.4] },
    { kind: 'café', at: [-14.4, 0, 10] },
  ],
});
