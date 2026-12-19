import { AIR } from '../../map/build';
import { circuit } from '../circuit';

export const orla = circuit({
  id: 'kart-orla',
  name: 'orla do picolé',
  about: 'pé embaixo na beira do mar. cuidado com o guarda-sol.',
  track: {
    points: [[0, 46], [-50, 52], [-96, 32], [-92, -10], [-52, -16], [-32, -48], [20, -54], [46, -20], [88, -28], [102, 12], [70, 42]],
    width: 14,
    shoulder: 4,
    walled: true,
    pads: [[0.08, -0.6], [0.5, 0.5], [0.78, 0]],
    jumps: [0.28, 0.66],
  },
  look: { road: 'sandstone', shoulder: 'sand', curbs: ['plastic_blue', 'wool_white'], wall: 'plastic_blue', wallHeight: 0.6, skirt: 'sandstone_bricks' },
  ground: 'sand',
  air: AIR.mar,
  boxes: [0.17, 0.4, 0.58, 0.9],
  pieces: [
    { kind: 'floor', at: [0, 0, 0], size: [44, 34], material: 'water', layer: 2 },
    { kind: 'prop', model: 'barco', at: [4, 0, 2], scale: 1.6 },
    { kind: 'prop', model: 'boia', at: [-10, 0, -6], scale: 2 },
  ],
  scatter: [
    { count: 82, room: 1.4, from: 0.8, to: 20, make: (at, _, random) => ({ kind: 'palm', at, height: 5 + random() * 2 }) },
    { count: 58, room: 1.8, from: 0.6, to: 10, make: (at, _, random) => ({ kind: 'parasol', at, cloth: random() < 0.5 ? 'wool_red' : 'wool_blue' }) },
    { count: 20, room: 2.6, from: 0.8, to: 6, make: (at, turn) => ({ kind: 'stall', at, turn, width: 4, cloth: 'plastic_yellow' }) },
    { count: 20, room: 1.6, from: 1, to: 12, make: (at, turn) => ({ kind: 'prop', model: 'boia', at, turn, scale: 1.5 }) },
    { count: 17, room: 3.4, from: 4, to: 22, make: (at, _, random) => ({ kind: 'rock', at, size: [5, 2 + random() * 2, 4] }) },
  ],
});
