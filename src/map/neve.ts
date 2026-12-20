import type { Piece } from '../pieces';
import { AIR, at, crates, plan, ring } from './build';
import { house } from './buildings';
import { outskirts, WIDER } from './lots';
import { cottage, grove, reindeer, snowFort } from './lots/country';

export const neve = plan({
  id: 'neve',
  name: 'neve',
  about: 'cabana, lago congelado e boneco de neve servindo de escudo.',
  half: [26 + WIDER, 32],
  ground: 'snow',
  wall: { material: 'stone', height: 4.4 },
  air: AIR.frio,
  blue: [
    ...outskirts(26, [5.5, 15.5, 25.5], [snowFort, cottage({ wall: 'oak_planks', trim: 'dark_planks', roof: 'gable', roofing: 'snow' }), grove('pinheiro'), grove('pinheiro'), snowFort, reindeer, reindeer, grove('pinheiro'), cottage({ wall: 'dark_planks', trim: 'oak_log_side', roof: 'gable', roofing: 'snow' }), cottage({ wall: 'dark_planks', trim: 'oak_log_side', roof: 'gable', roofing: 'snow' }), reindeer, snowFort]),
    ...house({ at: [-15, 20], size: [9, 8], wall: 'dark_planks', trim: 'oak_log_side', north: 'door', east: 'door', south: 'window', roof: 'gable', roofing: 'snow' }),
    ...house({ at: [15.4, 12], size: [8, 9], wall: 'oak_planks', trim: 'dark_planks', west: 'door', south: 'door', north: 'window', roof: 'gable', roofing: 'snow' }),
    { kind: 'table', at: [-16.4, 0.06, 20.6], stools: true },
    { kind: 'bed', at: [17.6, 0.06, 9.4], cloth: 'wool_red' },
    { kind: 'shelf', at: [12.9, 0.06, 15.9], turn: 2 },
    { kind: 'rug', at: [-14, 0.06, 18.6], size: [2.6, 1.8], cloth: 'wool_red' },
    ...at('snowman', [-4.6, 15], [5.4, 21], [9, 4.4], [-18.6, 6], [21.6, 22]),
    ...[[-22, 12, 6], [22.4, 4, 6.4], [8.6, 26.6, 5.6], [-8, 27, 6], [-9.6, 9.4, 5.2], [22, 27, 6.6]].map(([x, z, height]): Piece => ({ kind: 'prop', model: 'pinheiro', at: [x, 0, z], scale: height / 5 })),
    { kind: 'rock', at: [1.6, 0, 11], size: [2.6, 1.5, 2.2] },
    { kind: 'rock', at: [-13, 0, 4.6], size: [2.4, 1.4, 2] },
    { kind: 'rock', at: [16, 0, 24], size: [2, 1.2, 1.8] },
    { kind: 'car', at: [4, 0, 7], turn: 1, model: 'jipe', paint: 'tinta vermelha' },
    { kind: 'cart', at: [3.6, 0, 16], turn: 1, load: 'snow' },
    { kind: 'prop', model: 'treno', at: [-2, 0, 25], turn: 1 },
    { kind: 'prop', model: 'rena', at: [13, 0, 28], turn: 3 },
    { kind: 'prop', model: 'rena', at: [-21, 0, 15.6] },
    { kind: 'prop', model: 'fogueira', at: [3, 0, 23.4] },
    { kind: 'prop', model: 'presente', at: [-18.4, 0.06, 23.2] },
    { kind: 'prop', model: 'presente', at: [-17.4, 0.06, 23.4], scale: 0.7 },
    { kind: 'prop', model: 'pinheiro', at: [-21.6, 0, 20.6], scale: 0.9 },
    { kind: 'prop', model: 'pinheiro', at: [12.6, 0, 3.2], scale: 1.1 },
    { kind: 'bench', at: [3, 0, 25.2] },
    { kind: 'fence', at: [-5.4, 0, 21.6], length: 5 },
    { kind: 'fence', at: [10.4, 0, 17.6], length: 4 },
    ...at('lamp', [-9, 16], [10, 12]),
    ...at('barrel', [-9.4, 22.6], [10.4, 8.6], [18, 19], [-21.6, 25]),
    ...crates([-9.6, 18.6, 1.1], [20.4, 18.2, 1.2], [-3.4, 6.4, 1.2]),
  ],
  // Lago congelado.
  center: [{ kind: 'floor', at: [0, 0, 0], size: [15, 9], material: 'water' }, { kind: 'rock', at: [0, 0, 0], size: [2.6, 1.7, 2.6] }],
  snacks: [
    { kind: 'queijo', at: [-13.4, 0.06, 21.6] },
    { kind: 'café', at: [14, 0.06, 11] },
    { kind: 'café', at: [-20, 0, 3] },
    { kind: 'café', at: [44, 0, 21.5] },
    { kind: 'café', at: [-41, 0, 17.5] },
  ],
  scenery: [
    ...ring(38, 64, 52, (spot, i): Piece => ({ kind: 'prop', model: 'pinheiro', at: spot, scale: 1.7 + ((i * 7) % 5) * 0.2 })),
    ...ring(12, 110, 98, (spot, i): Piece => ({ kind: 'hill', at: spot, size: [52, 22 + ((i * 5) % 4) * 9, 44], layers: ['stone', 'snow', 'snow'] })),
  ],
});
