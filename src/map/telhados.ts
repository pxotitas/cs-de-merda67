import type { Piece } from '../pieces';
import { AIR, at, block, crates, plan } from './build';

/** Prédio: só o telhado dá pra pisar. */
const building = (x: number, z: number, top: number, width: number, depth: number, wall: 'brick_red' | 'plaster' | 'stone'): Piece[] => [
  block([x, -30, z], [width - 0.4, top + 29.6, depth - 0.4], wall, 0.02),
  block([x, top - 0.4, z], [width, 0.4, depth], 'stone', 0.04),
];
const plank = (x: number, y: number, z: number, width: number, depth: number): Piece => block([x, y - 0.12, z], [width, 0.12, depth], 'oak_planks', 0.01);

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
    ...building(-15, 18, 1, 10, 12, 'plaster'),
    ...building(15.4, 19, 0.5, 11, 10, 'stone'),
    ...building(16, 5, 2, 9, 9, 'brick_red'),
    ...building(-17, 4, 0.5, 8, 8.4, 'stone'),
    plank(-9.4, 0.5, 24.8, 1.8, 2.4),
    block([-9.8, 0, 22.8], [1.6, 0.5, 2.4], 'oak_planks', 0.01),
    plank(9.6, 0.25, 22.8, 2.6, 1.8),
    plank(0, 0, 15.4, 2.2, 17),
    plank(-16.4, 0.75, 10, 1.8, 4.6),
    plank(-9.4, 0.25, 4, 8.2, 1.8),
    // Rampa pro prédio mais alto.
    { kind: 'stairs', at: [15.6, 0.5, 11.6], size: [2, 1.5, 5], material: 'oak_planks', smooth: true },
    plank(9.2, 1, 3.4, 5.6, 1.6),
    { kind: 'tank', at: [18.4, 0.5, 21.6], radius: 1.3, height: 2.8 },
    { kind: 'tank', at: [-17.8, 1, 21.6], radius: 1.2, height: 2.6 },
    block([-13.6, 1, 15], [3, 1.3, 1.6], 'metal'),
    block([13, 0.5, 17], [2.6, 1.2, 1.4], 'metal'),
    block([17.4, 2, 5], [1.4, 1.5, 3], 'metal'),
    block([4.6, 0, 27], [3, 1.4, 1.6], 'metal'),
    { kind: 'sandbags', at: [14.4, 2, 1.8], length: 3.1 },
    ...crates([-17.6, 4.6, 1.2, 0.5], [-4.6, 26.4, 1.3], [-1.2, 5, 1.1], [12.6, 21.6, 1.1, 0.5], [0.4, 14, 0.9]),
    ...at('barrel', [6.6, 25.4], [-18.6, 14, 1], [19.4, 16, 0.5], [-19.6, 2, 0.5], [3, 4.6]),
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
    return block([Math.cos(angle) * 46 * far, -34, Math.sin(angle) * 58 * far], [12, 34 + ((i * 7) % 7) * 5, 12], (['brick_red', 'plaster', 'stone'] as const)[i % 3], 0.05);
  }),
});
