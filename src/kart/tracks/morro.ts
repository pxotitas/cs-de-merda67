import { AIR } from '../../map/build';
import { circuit } from '../circuit';

export const morro = circuit({
  id: 'kart-morro',
  name: 'subida do morro',
  about: 'sobe a ladeira, passa na laje e desce sem freio.',
  track: {
    points: [[0, 70, 0], [-48, 66, 0], [-72, 32, 2], [-46, 2, 6], [-72, -34, 10], [-38, -66, 12], [8, -50, 12], [48, -66, 10], [76, -32, 7], [46, 0, 4], [74, 32, 1], [48, 66, 0]],
    width: 12,
    shoulder: 2.5,
    walled: true,
    pads: [[0.22, 0], [0.63, 0.6]],
    jumps: [0.53],
  },
  look: { road: 'asphalt', shoulder: 'cobblestone', curbs: ['plastic_yellow', 'plastic_blue'], wall: 'brick_red', wallHeight: 0.9, skirt: 'brick_red' },
  ground: 'dirt',
  air: AIR.quente,
  boxes: [0.12, 0.34, 0.58, 0.82],
  scatter: [
    { count: 60, room: 4.6, from: 1.5, to: 20, make: (at, turn, random) => ({ kind: 'building', at, turn, size: [6.5, 5 + random() * 11, 6.5], material: random() < 0.6 ? 'brick_red' : 'plaster' }) },
    { count: 20, room: 1.2, from: 0.8, to: 4, make: (at) => ({ kind: 'waterTank', at, legs: 3 }) },
    { count: 37, room: 1.1, from: 0.6, to: 4, make: (at) => ({ kind: 'pole', at }) },
    { count: 24, room: 2.4, from: 0.8, to: 4, make: (at, turn, random) => ({ kind: 'car', at, turn, model: random() < 0.4 ? 'kombi' : 'sedan', paint: random() < 0.5 ? 'tinta azul' : 'tinta branca' }) },
    { count: 37, room: 2, from: 1, to: 15, make: (at) => ({ kind: 'tree', at, height: 5 }) },
  ],
});
