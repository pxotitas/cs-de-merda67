import { AIR } from '../../map/build';
import { circuit } from '../circuit';

export const curral = circuit({
  id: 'kart-curral',
  name: 'curral do grau',
  about: 'a pista de aprender. curva larga, feno e cheiro de bicho.',
  track: {
    points: [[0, 60], [-45, 60], [-76, 36], [-60, 0], [-72, -38], [-32, -62], [10, -40], [46, -60], [80, -30], [60, 5], [76, 40], [40, 60]],
    width: 13,
    shoulder: 3.5,
    walled: true,
    pads: [[0.3, 0.5], [0.72, -0.5]],
    jumps: [0.46],
  },
  look: { road: 'dirt', shoulder: 'grass_top', curbs: ['wool_white', 'wool_red'], wall: 'hay', wallHeight: 0.8, skirt: 'dirt' },
  ground: 'grass_top',
  air: AIR.limpo,
  boxes: [0.14, 0.39, 0.62, 0.86],
  pieces: [{ kind: 'windmill', at: [2, 0, 10] }, { kind: 'well', at: [-22, 0, 22], stone: 'cobblestone' }],
  scatter: [
    { count: 44, room: 1.6, from: 1, to: 10, make: (at, turn) => ({ kind: 'hay', at, turn }) },
    { count: 78, room: 2.2, from: 3, to: 26, make: (at, _, random) => ({ kind: 'tree', at, height: 4 + random() * 2.5 }) },
    { count: 24, room: 2.5, from: 2, to: 12, make: (at, turn) => ({ kind: 'cart', at, turn, load: 'hay' }) },
    { count: 51, room: 1, from: 0.5, to: 9, make: (at) => ({ kind: 'bush', at, size: 1 }) },
    { count: 9, room: 11, from: 14, to: 26, make: (at, _, random) => ({ kind: 'hill', at, size: [20, 6 + random() * 6, 18] }) },
  ],
});
