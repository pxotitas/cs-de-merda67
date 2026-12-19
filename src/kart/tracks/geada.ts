import { AIR } from '../../map/build';
import { circuit } from '../circuit';

export const geada = circuit({
  id: 'kart-geada',
  name: 'geada braba',
  about: 'serrinha cheia de cotovelo. quem derrapa bem ganha.',
  track: {
    points: [[0, 64, 0], [-40, 72, 1], [-74, 54, 2.5], [-72, 26, 4.5], [-58, 4, 6], [-78, -14, 7], [-58, -56, 5], [-12, -66, 3], [4, -26, 2], [34, -8, 2], [56, -50, 1], [90, -36, 0], [84, 16, 0], [48, 36, 0], [44, 66, 0]],
    width: 12,
    shoulder: 3,
    walled: true,
    pads: [[0.28, 0.4], [0.9, 0]],
    jumps: [0.4],
  },
  look: { road: 'stone', shoulder: 'snow', curbs: ['wool_red', 'wool_white'], wall: 'snow', wallHeight: 0.9, skirt: 'snow' },
  ground: 'snow',
  air: { ...AIR.frio, fog: [60, 190] },
  boxes: [0.1, 0.33, 0.55, 0.78],
  scatter: [
    { count: 136, room: 1.7, from: 0.8, to: 26, make: (at, turn, random) => ({ kind: 'prop', model: random() < 0.7 ? 'pinheiro' : 'pinheiro-torto', at, turn, scale: 1.5 + random() * 1.3 }) },
    { count: 37, room: 1.2, from: 0.5, to: 6, make: (at, turn) => ({ kind: 'prop', model: 'boneco-de-neve', at, turn, scale: 1.3 }) },
    { count: 14, room: 2.2, from: 1, to: 8, make: (at, turn) => ({ kind: 'prop', model: 'rena', at, turn, scale: 1.4 }) },
    { count: 24, room: 1, from: 0.5, to: 6, make: (at, turn) => ({ kind: 'prop', model: 'presente', at, turn, scale: 1.8 }) },
    { count: 10, room: 12, from: 12, to: 26, make: (at, _, random) => ({ kind: 'hill', at, size: [22, 8 + random() * 9, 20] }) },
  ],
});
