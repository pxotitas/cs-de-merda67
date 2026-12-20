import type { Piece } from '../pieces';
import { AIR, at, crates, plan, ring, sea } from './build';
import { outskirts, WIDER } from './lots';
import { boats, kiosk, lifeguard, sunbathers, volleyball } from './lots/shore';

export const praia = plan({
  id: 'praia',
  name: 'praia',
  about: 'guarda-sol, quiosque e um píer no meio. cuidado com a canela na pedra.',
  half: [30 + WIDER, 30],
  ground: 'sand',
  wall: { material: 'sandstone', height: 3.6 },
  air: AIR.mar,
  blue: [
    ...outskirts(30, [6, 16.5, 25], [volleyball, sunbathers('wool_red', 'plastic_yellow'), boats, kiosk('wool_blue'), boats, sunbathers('plastic_orange', 'wool_blue'), kiosk('wool_red'), lifeguard, sunbathers('wool_blue', 'wool_red'), lifeguard, volleyball, boats]),
    // Píer comprido que corta o mapa.
    { kind: 'deck', at: [15, 0, 4], size: [26, 1.4, 4] },
    { kind: 'stairs', at: [5, 0, 8], size: [3, 1.4, 4], material: 'oak_planks' },
    { kind: 'stairs', at: [22, 0, 8], size: [3, 1.4, 4], material: 'oak_planks' },
    { kind: 'sandbags', at: [12, 1.4, 5.4], length: 3.1 },
    ...[[-21, 22, 'wool_red'], [-14, 16, 'wool_blue'], [-22, 10, 'plastic_yellow'], [8, 20, 'wool_red'], [17, 14, 'wool_blue'], [24, 21, 'plastic_orange'], [-6.6, 21.4, 'plastic_yellow']].map(([x, z, cloth]): Piece => ({ kind: 'parasol', at: [x as number, 0, z as number], cloth: cloth as 'wool_red' })),
    { kind: 'stall', at: [-10, 0, 8.4], turn: 2, width: 5, cloth: 'leaves' },
    { kind: 'stall', at: [15, 0, 24], width: 4, cloth: 'wool_red' },
    ...[[-26, 16, 6], [27, 12, 5.6], [-17, 26, 6.4], [2, 16, 5.4], [-3.6, 8, 5], [26, 26, 6]].map(([x, z, height]): Piece => ({ kind: 'palm', at: [x, 0, z], height })),
    { kind: 'rock', at: [-17, 0, 5], size: [3, 1.8, 2.6] },
    { kind: 'rock', at: [10.4, 0, 13], size: [2.2, 1.3, 2] },
    { kind: 'rock', at: [-25, 0, 4], size: [2.4, 2, 2.4] },
    { kind: 'fence', at: [-1, 0, 23.4], length: 5 },
    { kind: 'car', at: [30, 0, 12], model: 'kombi', paint: 'tinta amarela' },
    { kind: 'cart', at: [-13, 0, 22.6], turn: 1, load: 'plastic_orange' },
    { kind: 'prop', model: 'barco', at: [-27, 0, 9.6], turn: 1 },
    { kind: 'prop', model: 'barco', at: [21.4, 0, 26.6] },
    { kind: 'prop', model: 'bau', at: [-24.4, 0, 27] },
    { kind: 'prop', model: 'boia', at: [-13.4, 0, 1.5] },
    ...at('barrel', [-7.4, 12], [19.6, 18.6], [12, 26], [-25, 24.4], [9, 7.4]),
    ...crates([-12.6, 10.6, 1.1], [20, 10.6, 1.3], [4, 12.4, 1.2], [-3, 19, 1.1]),
    { kind: 'floor', at: [-20, 0, 1.5], size: [18, 3], material: 'water' },
  ],
  center: [{ kind: 'deck', at: [0, 0, 0], size: [5, 1.4, 4] }],
  snacks: [
    { kind: 'espetinho', at: [17, 1.4, 4] },
    { kind: 'coco', at: [-10, 0, 10.8] },
    { kind: 'picolé', at: [15, 0, 21.4] },
    { kind: 'coco', at: [34, 0, 2.5] },
    { kind: 'picolé', at: [-49, 0, 12.5] },
  ],
  scenery: [
    ...ring(26, 66, 44, (spot, i): Piece => ({ kind: 'palm', at: spot, height: 8 + (i % 3) * 1.6 })),
    ...sea(-0.35, (x, z) => Math.abs(x) > 90 || Math.abs(z) > 70),
    ...ring(6, 124, 96, (spot, i): Piece => ({ kind: 'hill', at: [spot[0], 0, Math.abs(spot[2])], size: [60, 14 + (i % 3) * 5, 40], layers: ['sandstone', 'sand', 'sand'] })),
  ],
});
