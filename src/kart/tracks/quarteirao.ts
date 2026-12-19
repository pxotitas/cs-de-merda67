import { AIR } from '../../map/build';
import { circuit } from '../circuit';

export const quarteirao = circuit({
  id: 'kart-quarteirao',
  name: 'volta no quarteirão',
  about: 'rua, esquina e prédio. o táxi não vai sair da frente.',
  track: {
    points: [[0, 64], [-52, 64], [-76, 46], [-74, 14], [-50, 0], [-26, -14], [-22, -44], [0, -66], [42, -66], [68, -46], [66, -14], [40, 4], [42, 34], [34, 58]],
    width: 13,
    shoulder: 2.5,
    walled: true,
    pads: [[0.05, 0], [0.48, 0.5]],
    jumps: [0.61],
  },
  look: { road: 'asphalt', shoulder: 'stone', curbs: ['plastic_yellow', 'gun_dark'], wall: 'plastic_yellow', wallHeight: 0.7, skirt: 'stone' },
  ground: 'asphalt',
  air: AIR.cidade,
  boxes: [0.16, 0.38, 0.7, 0.92],
  pieces: [{ kind: 'fountain', at: [4, 0, 12] }],
  scatter: [
    { count: 57, room: 6, from: 2, to: 21, make: (at, turn, random) => ({ kind: 'building', at, turn, size: [8.5, 9 + random() * 20, 8.5], material: random() < 0.4 ? 'plaster' : random() < 0.6 ? 'stone' : 'brick_red' }) },
    { count: 44, room: 2.4, from: 0.6, to: 4, make: (at, turn, random) => ({ kind: 'car', at, turn, model: random() < 0.5 ? 'taxi' : 'sedan', paint: random() < 0.5 ? 'tinta vermelha' : 'tinta azul' }) },
    { count: 44, room: 0.8, from: 0.4, to: 3, make: (at) => ({ kind: 'lamp', at }) },
    { count: 34, room: 0.7, from: 0.3, to: 3, make: (at, turn) => ({ kind: 'prop', model: 'cone', at, turn, scale: 1.4 }) },
    { count: 24, room: 2, from: 1, to: 10, make: (at) => ({ kind: 'tree', at, height: 5 }) },
  ],
});
