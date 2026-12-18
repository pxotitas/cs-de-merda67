import type { Piece } from '../pieces';
import { BRIDGE_LIFT } from '../pieces/bridge';
import { AIR, at, block, crates, plan } from './build';

/** Pilar de pedra que sobe do nada, com grama em cima. */
const pillar = (x: number, z: number, top: number, size: number): Piece[] => [
  block([x, -12, z], [size * 0.8, top + 11.4, size * 0.8], 'stone', 0.3),
  block([x, top - 0.6, z], [size, 0.6, size], 'grass_top', 0.1),
];

export const torres = plan({
  id: 'torres',
  name: 'torres',
  about: 'pilares no vazio. feito pra rojão, mola e pulo. tem caminho a pé também.',
  half: [26, 38],
  ground: null,
  air: AIR.mar,
  screen: { at: [0, 0.2, 37.14] },
  blue: [
    { kind: 'island', at: [0, 0, 31], size: [18, 13], top: 'grass_top' },
    block([0, 0, 37.5], [12, 3.4, 0.6], 'stone_bricks'),
    { kind: 'tree', at: [-7, 0, 34], height: 5 },
    { kind: 'bush', at: [7, 0, 34.4] },
    { kind: 'bench', at: [7.6, 0, 30], turn: 1 },
    { kind: 'prop', model: 'fogueira', at: [-5.8, 0, 31] },
    // Ponte a pé, com cobertura no meio.
    { kind: 'bridge', at: [0, 0, 16.75], size: [3.2, 17.1] },
    ...crates([-1, 18.6, 1.1, BRIDGE_LIFT], [1, 14, 1, BRIDGE_LIFT]),
    // Caminho de pulos pelos lados.
    ...[[9.6, 22.6, 0.6], [12, 18.6, 1.4], [13, 14.4, 2.2], [12, 10.2, 1.4], [-9.6, 22.6, 0.4], [-11.6, 18.4, 0.8], [-12, 14.2, 0.8], [-11, 10, 0.4]].flatMap(([x, z, top]) => pillar(x, z, top, 2.8)),
    // Torres altas: só chega voando.
    ...pillar(20.6, 20, 8, 5),
    ...pillar(-20, 12, 6.5, 5),
    ...pillar(6.6, 16, 5, 3),
    { kind: 'sandbags', at: [20.6, 8, 18.2], length: 2.5 },
    { kind: 'sandbags', at: [-20, 6.5, 10.2], length: 2.5 },
    // Metade azul da ilha do meio.
    block([-7.4, 0, 5], [0.8, 2.6, 4], 'stone_bricks_mossy', 0.15),
    { kind: 'column', at: [7, 0, 6], height: 3.6, material: 'stone' },
    { kind: 'rock', at: [3.4, 0, 4], size: [2, 1.3, 1.8] },
    ...at('barrel', [5.4, 7.6], [-5, 7.4], [6, 27], [-6.4, 28]),
    ...at('lamp', [-3, 25.6], [3, 25.6], [-10, 1.6]),
  ],
  center: [
    { kind: 'island', at: [0, 0, 0], size: [26, 18], top: 'grass_top' },
    { kind: 'tower', at: [0, 0, 0], height: 5 },
  ],
  snacks: [
    { kind: 'pão', at: [20.6, 8, 20.8] },
    { kind: 'pão', at: [-20, 6.5, 12.8] },
    { kind: 'maçã', at: [10, 0, 3] },
  ],
  posters: [
    { at: [-4.4, 1.2, 37.16] },
    { at: [4.4, 1.2, 37.16] },
    { at: [-7.84, 0.7, 5], turn: 1 },
    { at: [-6.96, 0.7, 5], turn: 3 },
  ],
  scenery: Array.from({ length: 16 }, (_, i): Piece => {
    const angle = (i / 16) * Math.PI * 2 + 0.2;
    return { kind: 'island', at: [Math.cos(angle) * (58 + (i % 3) * 16), -10 + ((i * 7) % 6) * 7, Math.sin(angle) * (76 + (i % 2) * 18)], size: [10 + (i % 4) * 4, 10 + (i % 3) * 4], top: 'grass_top' };
  }),
});
