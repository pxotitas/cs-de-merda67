import { AIR } from '../../map/build';
import { circuit } from '../circuit';

export const fosso = circuit({
  id: 'kart-fosso',
  name: 'fosso do rei',
  about: 'sobe na muralha, pula o fosso e torce pra catapulta estar sem munição.',
  track: {
    points: [[0, 66, 0], [-46, 72, 0], [-82, 46, 0], [-72, 6, 3], [-36, -6, 6], [-32, -46, 8], [10, -68, 8], [52, -48, 8], [46, -6, 5], [82, 14, 2], [80, 54, 0], [42, 72, 0]],
    width: 12,
    shoulder: 2,
    walled: true,
    pads: [[0.36, 0], [0.58, -0.5]],
    jumps: [0.63],
  },
  look: { road: 'cobblestone', shoulder: 'stone_bricks', curbs: ['wool_red', 'plastic_yellow'], wall: 'stone_bricks', wallHeight: 1.1, skirt: 'stone_bricks' },
  ground: 'grass_top',
  air: AIR.limpo,
  boxes: [0.13, 0.31, 0.5, 0.8],
  pieces: [
    { kind: 'floor', at: [2, 0, 28], size: [60, 22], material: 'water', layer: 2 },
    ...([[-16, 14], [20, 14], [-16, 42], [20, 42]] as const).map(([x, z]) => ({ kind: 'tower' as const, at: [x, 0, z] as const, height: 13 })),
  ],
  scatter: [
    { count: 24, room: 3.2, from: 2, to: 14, make: (at) => ({ kind: 'tower', at, height: 10 }) },
    { count: 17, room: 2.8, from: 1, to: 6, make: (at, turn, random) => ({ kind: 'prop', model: random() < 0.5 ? 'catapulta' : 'balista', at, turn, scale: 1.5 }) },
    { count: 44, room: 0.9, from: 0.4, to: 4, make: (at, _, random) => ({ kind: 'flag', at, cloth: random() < 0.5 ? 'wool_red' : 'plastic_yellow', height: 6 }) },
    { count: 85, room: 2, from: 3, to: 24, make: (at, _, random) => ({ kind: 'tree', at, height: 4 + random() * 3 }) },
  ],
});
