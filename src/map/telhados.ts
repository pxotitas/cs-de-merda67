import type { Piece } from '../pieces';
import { BRIDGE_LIFT } from '../pieces/bridge';
import { AIR, at, block, crates, plan } from './build';

/** Prédio: só o telhado dá pra pisar. */
const building = (x: number, z: number, top: number, width: number, depth: number, wall: 'brick_red' | 'plaster' | 'stone'): Piece[] => [
  block([x, -30, z], [width - 0.4, top + 29.6, depth - 0.4], wall, 0.02),
  block([x, top - 0.4, z], [width, 0.4, depth], 'stone', 0.04),
];

export const telhados = plan({
  id: 'telhados',
  name: 'telhados',
  about: 'de prédio em prédio por cima da tábua. não olha pra baixo.',
  half: [26, 36],
  ground: null,
  air: AIR.cidade,
  screen: { at: [0, 0.2, 35.1] },
  blue: [
    ...building(0, 29.6, 0, 18, 12, 'brick_red'),
    block([0, 0, 35.4], [18, 3.4, 0.4], 'brick_red'),
    ...building(-15, 19.6, 1, 10, 12, 'plaster'),
    ...building(15.4, 20.6, 0.5, 11, 10, 'stone'),
    ...building(16, 5, 2, 9, 9, 'brick_red'),
    ...building(-17, 4, 0.5, 8, 8.4, 'stone'),
    // Do telhado do time pros dois vizinhos, pro meio, e do meio pros de trás.
    { kind: 'bridge', at: [-8.525, 0, 24.5], turn: 1, size: [1.9, 4.05], rise: 1 },
    { kind: 'bridge', at: [9.175, 0, 24.5], turn: 3, size: [1.9, 2.55], rise: 0.5 },
    { kind: 'bridge', at: [0, 0, 15.3], size: [2.2, 17.8] },
    { kind: 'bridge', at: [-16.4, 0.5, 10.775], turn: 2, size: [1.9, 6.75], rise: 0.5 },
    { kind: 'bridge', at: [-9.675, 0, 4], turn: 1, size: [1.9, 7.75], rise: 0.5 },
    { kind: 'bridge', at: [8.975, 0, 3.4], turn: 3, size: [1.9, 6.15], rise: 2 },
    { kind: 'bridge', at: [15.6, 0.5, 12.625], size: [2, 7.35], rise: 1.5 },
    { kind: 'tank', at: [18.4, 0.5, 21.6], radius: 1.3, height: 2.8 },
    { kind: 'tank', at: [-17.8, 1, 21.6], radius: 1.2, height: 2.6 },
    block([-13.6, 1, 15], [3, 1.3, 1.6], 'metal'),
    block([13, 0.5, 17], [2.6, 1.2, 1.4], 'metal'),
    block([17.4, 2, 5], [1.4, 1.5, 3], 'metal'),
    block([4.6, 0, 27], [3, 1.4, 1.6], 'metal'),
    { kind: 'sandbags', at: [14.4, 2, 1.8], length: 3.1 },
    ...crates([-17.6, 4.6, 1.2, 0.5], [-4.6, 26.4, 1.3], [-1.2, 5, 1.1], [12.6, 21.6, 1.1, 0.5], [0.4, 14, 0.9, BRIDGE_LIFT]),
    ...at('barrel', [6.6, 25.4], [-18.6, 15, 1], [19.4, 17, 0.5], [-19.6, 2, 0.5], [3, 4.6]),
    ...at('lamp', [-7.6, 30], [7.6, 30], [-11.4, 20, 1], [4.4, 1.6]),
  ],
  center: [...building(0, 0, 0, 13, 14, 'brick_red'), block([0, 0, 0], [3.4, 2.4, 2.4], 'plaster')],
  snacks: [
    { kind: 'sanduíche', at: [16, 2, 7.4] },
    { kind: 'café', at: [-15, 1, 18] },
  ],
  posters: [
    { at: [-7, 1.2, 35.16] },
    { at: [-4.4, 1.2, 35.16] },
    { at: [4.4, 1.2, 35.16] },
    { at: [7, 1.2, 35.16] },
  ],
  scenery: Array.from({ length: 34 }, (_, i): Piece => {
    const angle = (i / 34) * Math.PI * 2 + 0.1;
    const far = 1 + ((i * 5) % 4) * 0.28;
    return { kind: 'building', at: [Math.cos(angle) * 46 * far, -34, Math.sin(angle) * 58 * far], size: [12, 34 + ((i * 7) % 7) * 5, 12], material: (['brick_red', 'plaster', 'stone'] as const)[i % 3] };
  }),
});
