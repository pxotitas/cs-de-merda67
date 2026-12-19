import { AIR } from '../../map/build';
import { circuit } from '../circuit';

export const covaRasa = circuit({
  id: 'kart-cova-rasa',
  name: 'cova rasa',
  about: 'a pista cruza por cima dela mesma no meio do cemitério.',
  track: {
    points: [[-10, 74, 0], [-52, 66, 0], [-80, 30, 0], [-50, -2, 0], [0, -10, 0], [50, -15, 0], [80, -46, 0], [46, -76, 2], [4, -66, 5], [0, -32, 7], [2, 0, 7], [16, 25, 5.5], [50, 32, 3], [62, 56, 1], [32, 75, 0]],
    width: 12,
    shoulder: 2.5,
    walled: true,
    pads: [[0.24, 0], [0.66, 0]],
    jumps: [0.42],
  },
  look: { road: 'stone_bricks', shoulder: 'cobblestone_mossy', curbs: ['stone', 'plastic_orange'], wall: 'stone_bricks_mossy', wallHeight: 1, skirt: 'stone_bricks' },
  ground: 'dirt',
  air: { ...AIR.sombrio, fog: [28, 120] },
  boxes: [0.1, 0.3, 0.52, 0.84],
  scatter: [
    { count: 153, room: 1.1, from: 0.5, to: 15, make: (at, turn) => ({ kind: 'tomb', at, turn }) },
    { count: 37, room: 1.6, from: 0.5, to: 9, make: (at, turn) => ({ kind: 'coffin', at, turn }) },
    { count: 44, room: 1.1, from: 0.5, to: 8, make: (at, turn) => ({ kind: 'prop', model: 'abobora', at, turn, scale: 2 }) },
    { count: 58, room: 1.8, from: 1.5, to: 22, make: (at, turn, random) => ({ kind: 'prop', model: 'pinheiro-torto', at, turn, scale: 1.8 + random() }) },
    { count: 14, room: 1.6, from: 1, to: 8, make: (at, turn) => ({ kind: 'prop', model: 'obelisco', at, turn, scale: 2 }) },
  ],
});
