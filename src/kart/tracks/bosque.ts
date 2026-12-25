import { AIR } from '../../map/build';
import { circuit } from '../circuit';

export const bosque = circuit({
  id: 'kart-bosque',
  name: 'bosque do lampião',
  about: 'sobe o morrinho no meio das árvores. segue a luz e não encosta na cerca.',
  track: {
    points: [[0, 64, 0], [-44, 70, 0], [-80, 44, 1], [-70, 0, 4], [-82, -40, 5], [-40, -64, 3], [-6, -30, 1], [34, -26, 0], [52, -64, 0], [84, -34, 0], [70, 14, 0], [78, 52, 0], [42, 70, 0]],
    width: 11,
    shoulder: 2.5,
    walled: true,
    pads: [[0.4, 0], [0.76, 0.5]],
    jumps: [0.58],
  },
  look: { road: 'dirt', shoulder: 'grass_top', curbs: ['wool_white', 'wool_red'], wall: 'stone_bricks', wallHeight: 0.8, skirt: 'dirt' },
  ground: 'grass_top',
  air: AIR.limpo,
  boxes: [0.15, 0.36, 0.64, 0.88],
  scatter: [
    { count: 130, room: 2, from: 2, to: 26, make: (at, _, random) => ({ kind: 'tree', at, height: 4 + random() * 4 }) },
    { count: 36, room: 0.7, from: 0.5, to: 2, make: (at) => ({ kind: 'lamp', at }) },
    { count: 16, room: 2.5, from: 2, to: 10, make: (at, turn) => ({ kind: 'fence', at, turn, length: 4 }) },
    { count: 10, room: 10, from: 14, to: 28, make: (at, _, random) => ({ kind: 'hill', at, size: [18, 5 + random() * 5, 16] }) },
  ],
});
