import { circuit } from '../circuit';

export const churrasqueira = circuit({
  id: 'kart-churrasqueira',
  name: 'churrasqueira',
  about: 'acenderam demais. sem muro: quem sai da brasa vira espetinho.',
  track: {
    points: [[0, 54, 3], [-42, 64, 3], [-84, 42, 4], [-88, -6, 6], [-46, -14, 6], [-52, -54, 5], [-10, -74, 4], [22, -36, 4], [62, -64, 5], [94, -32, 6], [66, 6, 5], [88, 44, 3], [46, 64, 3]],
    width: 13,
    shoulder: 0.8,
    walled: false,
    pads: [[0.2, 0], [0.75, -0.4]],
    jumps: [0.33, 0.56],
  },
  look: { road: 'gun_dark', shoulder: 'clay', curbs: ['plastic_orange', 'gun_metal'], wall: 'clay', wallHeight: 0.5, skirt: 'clay' },
  ground: 'lava',
  air: { horizon: '#a8452a', zenith: '#3a1a22', sun: '#ffb27a', sunPower: 2, ambient: '#e8a888', bounce: '#c25a2c', fog: [45, 170] },
  boxes: [0.12, 0.4, 0.63, 0.88],
  scatter: [
    { count: 44, room: 4, from: 3, to: 26, make: (at, _, random) => ({ kind: 'rock', at, size: [6 + random() * 3, 3 + random() * 7, 6] }) },
    { count: 44, room: 2.4, from: 1.5, to: 10, make: (at, turn) => ({ kind: 'prop', model: 'espetinho', at, turn, scale: 9 }) },
    { count: 27, room: 2, from: 1.5, to: 9, make: (at, turn) => ({ kind: 'prop', model: 'fogueira', at, turn, scale: 2.4 }) },
    { count: 10, room: 11, from: 12, to: 26, make: (at, _, random) => ({ kind: 'hill', at, size: [22, 12 + random() * 14, 20] }) },
  ],
});
