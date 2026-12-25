import { AIR } from '../../map/build';
import { circuit } from '../circuit';

export const oasis = circuit({
  id: 'kart-oasis',
  name: 'oásis do camelo',
  about: 'areia, palmeira e ruína. o camelo não dá carona.',
  track: {
    points: [[0, 62], [-50, 64], [-82, 34], [-58, 6], [-80, -36], [-42, -66], [0, -44], [42, -68], [82, -42], [62, -4], [84, 36], [48, 62]],
    width: 12,
    shoulder: 3,
    walled: true,
    pads: [[0.22, 0.5], [0.68, -0.5]],
    jumps: [0.5],
  },
  look: { road: 'sandstone_bricks', shoulder: 'sand', curbs: ['wool_white', 'plastic_yellow'], wall: 'sandstone', wallHeight: 0.9, skirt: 'sandstone' },
  ground: 'sand',
  air: AIR.limpo,
  boxes: [0.12, 0.37, 0.61, 0.85],
  pieces: [{ kind: 'floor', at: [0, 0, 8], size: [36, 24], material: 'water', layer: 2 }, { kind: 'well', at: [-24, 0, 30], stone: 'sandstone' }],
  scatter: [
    { count: 70, room: 2, from: 2, to: 20, make: (at, _, random) => ({ kind: 'palm', at, height: 4 + random() * 3 }) },
    { count: 30, room: 1, from: 1, to: 10, make: (at, _, random) => ({ kind: 'column', at, height: 2 + random() * 3, material: 'sandstone', broken: random() < 0.6 }) },
    { count: 40, room: 1.5, from: 1, to: 24, make: (at, _, random) => ({ kind: 'rock', at, size: [1 + random() * 2, 0.8 + random(), 1 + random() * 2] }) },
    { count: 10, room: 9, from: 14, to: 28, make: (at) => ({ kind: 'capstone', at, size: [14, 9, 14], material: 'sandstone' }) },
  ],
});
