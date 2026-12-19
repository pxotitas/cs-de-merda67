import type { Piece } from '../pieces';
import { AIR, at, block, crates, plan, ring } from './build';
import { outskirts, WIDER } from './lots';
import { cottage } from './lots/country';
import { junkyard, market, parking, pitch, square } from './lots/urban';

const line = (x: number, z: number, width: number, depth: number): Piece => ({ kind: 'floor', at: [x, 0, z], size: [width, depth], material: 'wool_white', layer: 2 });

export const estadio = plan({
  id: 'estadio',
  name: 'estádio',
  about: 'futebol com regras novas. arquibancada dos dois lados e o gol como trincheira.',
  half: [26 + WIDER, 38],
  ground: 'grass_top',
  wall: { material: 'plaster', height: 5 },
  air: AIR.limpo,
  blue: [
    ...outskirts(26, [7, 18.5, 30], [market('wool_red', 'wool_blue'), cottage({ wall: 'plaster', trim: 'stone', floor: 'stone', roof: 'flat' }), parking, pitch, junkyard('plastic_orange'), parking, pitch, cottage({ wall: 'plaster', trim: 'stone', floor: 'stone', roof: 'flat' }), square, parking, market('plastic_yellow', 'wool_blue'), junkyard('wool_blue')]),
    { kind: 'goal', at: [0, 0, 30] },
    line(0, 29.9, 30, 0.16),
    line(-15, 15, 0.16, 30),
    line(15, 15, 0.16, 30),
    line(0, 22, 14, 0.16),
    line(-7, 26, 0.16, 8),
    line(7, 26, 0.16, 8),
    // Arquibancada: degraus largos com passagem no meio.
    ...[8, 23].flatMap((z) => [
      block([19.4, 0, z], [1.4, 0.5, 11], 'stone', 0.02),
      block([20.8, 0, z], [1.4, 1, 11], 'stone', 0.02),
      block([22.2, 0, z], [1.4, 1.5, 11], 'stone', 0.02),
      block([23.6, 0, z], [1.4, 2, 11], 'stone', 0.02),
      block([25.1, 0, z], [1.6, 2.5, 11], 'stone', 0.02),
    ]),
    // Placas de propaganda em volta do campo.
    block([-17.4, 0, 6], [0.3, 1.1, 6], 'wool_blue', 0.02),
    block([-17.4, 0, 18], [0.3, 1.1, 6], 'plastic_yellow', 0.02),
    block([-17.4, 0, 27], [0.3, 1.1, 4], 'wool_red', 0.02),
    block([10, 0, 33.4], [7, 1.1, 0.3], 'plastic_orange', 0.02),
    block([-10, 0, 33.4], [7, 1.1, 0.3], 'wool_blue', 0.02),
    // Treino esquecido no gramado.
    ...crates([-6, 12, 1.4], [-4.7, 12.2, 1], [9, 16, 1.4], [3, 20, 1.2], [-10.4, 22, 1.3], [11, 6, 1.2]),
    { kind: 'sandbags', at: [4.4, 0, 8.4], length: 3.1 },
    { kind: 'sandbags', at: [-11, 0, 6.4], length: 3.1 },
    { kind: 'bench', at: [-20.6, 0, 12], turn: 1 },
    { kind: 'bench', at: [-20.6, 0, 22], turn: 1 },
    ...[-23.6, 15.6].map((x): Piece => ({ kind: 'flag', at: [x, 0, 35.6], cloth: 'wool_blue', height: 6 })),
    ...at('barrel', [-8, 17], [6.4, 13.4], [-21.4, 4], [17, 15.4], [-13.4, 30.6]),
    ...at('lamp', [-24, 16], [16.4, 1.8]),
  ],
  center: [line(0, 0, 30, 0.16), { kind: 'floor', at: [0, 0, 0], size: [1.2, 1.2], material: 'wool_white', layer: 2 }],
  snacks: [
    { kind: 'sanduíche', at: [23.6, 2, 23] },
    { kind: 'picolé', at: [-22.6, 0, 8] },
    { kind: 'picolé', at: [0, 0, 26] },
    { kind: 'sanduíche', at: [41, 0, 13.5] },
    { kind: 'picolé', at: [-33, 0, 5.5] },
  ],
  scenery: ring(32, 70, 60, ([x, , z], i): Piece => ({ kind: 'building', at: [x, 0, z], size: [9, 8 + ((i * 7) % 5) * 2, 9], material: i % 2 ? 'plaster' : 'stone' })),
});
