import { AIR } from '../../map/build';
import { circuit } from '../circuit';

export const lajeDoCeu = circuit({
  id: 'kart-laje-do-ceu',
  name: 'laje do céu',
  about: 'sem muro, sem chão e sem juízo. a última da copa.',
  track: {
    points: [[0, 74, 8], [-52, 74, 8], [-90, 42, 10], [-62, 0, 13], [-94, -42, 12], [-52, -80, 9], [0, -58, 7], [42, -84, 8], [90, -56, 11], [72, -8, 14], [94, 34, 11], [54, 72, 8]],
    width: 14,
    shoulder: 0.4,
    walled: false,
    pads: [[0.18, 0], [0.45, 0.4], [0.8, -0.4]],
    jumps: [0.3, 0.68],
  },
  look: { road: 'wool_white', stripe: 'wool_blue', shoulder: 'lamp_panel', curbs: ['wool_red', 'plastic_yellow'], wall: 'lamp_panel', wallHeight: 0.4, skirt: 'plaster' },
  ground: null,
  air: { ...AIR.limpo, horizon: '#f6c9d8', zenith: '#5a7fd6', fog: [120, 320] },
  boxes: [0.1, 0.37, 0.56, 0.9],
  scatter: [
    { count: 44, room: 5, from: 3, to: 40, make: ([x, , z], _, random) => ({ kind: 'island', top: 'grass_top', at: [x, -4 + random() * 12, z], size: [6 + random() * 6, 6 + random() * 5] }) },
    { count: 40, room: 5, from: 4, to: 42, make: ([x, , z], _, random) => ({ kind: 'block', at: [x, random() * 26 - 6, z], size: [7 + random() * 6, 1.6, 4 + random() * 3], material: 'wool_white', cut: 0.5 }) },
  ],
});
