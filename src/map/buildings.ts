import type { Piece } from '../pieces';
import { isWood, stoneFor } from '../pieces/masonry';
import type { Edge } from '../pieces/ring';
import { EAVES } from '../pieces/roof';
import type { SolidMaterial } from '../render/materials';

type Side = 'wall' | 'door' | 'arch' | 'window';

export interface House {
  /** Centro da casa no chão. */
  at: readonly [x: number, z: number];
  size: readonly [width: number, depth: number];
  height?: number;
  wall: SolidMaterial;
  trim?: SolidMaterial;
  floor?: SolidMaterial;
  north?: Side;
  south?: Side;
  east?: Side;
  west?: Side;
  /** gable: duas águas. flat: laje com mureta. */
  roof: 'gable' | 'flat';
  /** Sentido da cumeeira. */
  ridge?: 'northSouth' | 'eastWest';
  rise?: number;
  roofing?: SolidMaterial;
  /** Lados sem mureta na laje, pra entrar por uma escada. */
  open?: readonly Edge[];
}

const THICK = 0.4;
const WINDOW = { width: 2, height: 1.3, sill: 1.05 };
const PANE = 0.06;
const BASE = 0.06;
const PARAPET = { height: 0.63, thick: 0.3 };
const COPING = { height: 0.12, overhang: 0.05 };
/** Quanto a laje e a cinta entre andares passam da parede. */
const LEDGE = 0.1;
const BELT = 0.3;

function walls(house: House, y: number, height: number, sides: Record<Edge, Side>): Piece[] {
  const { at: [x, z], size: [w, d], wall: material, trim = 'dark_planks' } = house;
  const make = (side: Side, px: number, pz: number, turn: 0 | 1, length: number): Piece[] => {
    const common = { at: [px, y, pz] as const, turn, size: [length, height, THICK] as const, material, raised: y > 0 };
    switch (side) {
      case 'wall':
        return [{ kind: 'wall', ...common }];
      case 'door':
        return [{ kind: 'opening', ...common, hole: { width: 1.6, height: 2.4 }, trim }];
      case 'arch':
        return [{ kind: 'opening', ...common, hole: { width: 2.6, height: 2.9, round: true } }];
      case 'window':
        return [
          { kind: 'opening', ...common, hole: WINDOW, trim },
          { kind: 'fragile', look: 'vidro', at: [px, y + WINDOW.sill, pz], turn, size: [WINDOW.width, WINDOW.height, PANE] },
        ];
    }
  };
  const ex = w / 2 - THICK / 2;
  const ez = d / 2 - THICK / 2;
  return [
    ...make(sides.north, x, z - ez, 0, w - THICK * 2),
    ...make(sides.south, x, z + ez, 0, w - THICK * 2),
    ...make(sides.west, x - ex, z, 1, d),
    ...make(sides.east, x + ex, z, 1, d),
  ];
}

/** Uma peça só por quina, do chão ao telhado, mesmo em casa de dois andares. */
function corners({ at: [x, z], size: [w, d], trim = 'dark_planks' }: House, height: number): Piece[] {
  return [-1, 1].flatMap((sx) =>
    [-1, 1].map((sz): Piece => ({ kind: 'corner', at: [x + sx * (w / 2 - THICK / 2), 0, z + sz * (d / 2 - THICK / 2)], height, material: trim })),
  );
}

function roofOf(house: House, y: number): Piece[] {
  const { at: [x, z], size: [w, d], wall, trim = 'dark_planks', roof, ridge = 'northSouth', rise = 2.6, roofing = 'roof_tiles', open = [] } = house;
  if (roof === 'gable') {
    const along = ridge === 'northSouth';
    return [
      {
        kind: 'roof',
        at: [x, y, z],
        turn: along ? 0 : 1,
        size: [(along ? w : d) + EAVES.side * 2, rise, (along ? d : w) + EAVES.end * 2],
        material: roofing,
        gable: wall,
      },
    ];
  }
  const edge = isWood(trim) ? stoneFor(wall) : trim;
  const lip = COPING.overhang * 2;
  return [
    { kind: 'block', at: [x, y, z], size: [w + LEDGE * 2, 0.3, d + LEDGE * 2], material: edge, cut: 0 },
    { kind: 'ring', at: [x, y + 0.3, z], size: [w, PARAPET.height, d], thick: PARAPET.thick, material: wall, open },
    { kind: 'ring', at: [x, y + 0.3 + PARAPET.height, z], size: [w + lip, COPING.height, d + lip], thick: PARAPET.thick + lip, material: edge, open },
  ];
}

function groundFloor({ at: [x, z], size: [w, d], floor = 'oak_planks' }: House): Piece {
  return { kind: 'block', at: [x, 0, z], size: [w - THICK, BASE, d - THICK], material: floor, cut: 0 };
}

/** Casa térrea, pronta pra mobiliar. */
export function house(options: House): Piece[] {
  const { height = 3.4, north = 'wall', south = 'wall', east = 'wall', west = 'wall' } = options;
  return [
    groundFloor(options),
    ...walls(options, 0, height, { north, south, east, west }),
    ...corners(options, height),
    ...roofOf(options, height),
  ];
}

const STAIR_WIDTH = 1.5;
const STAIR_LENGTH = 4.8;
const STOREY = 3.2;
const SLAB = 0.25;

/** Altura do piso de cima em twoStoryHouse. */
export const UPPER_FLOOR = STOREY + SLAB;

/**
 * Sobrado. A escada fica encostada na parede do oeste e sobe pro norte;
 * precisa de pelo menos 7 de largura e 8 de profundidade.
 */
export function twoStoryHouse(options: House): Piece[] {
  const { at: [x, z], size: [w, d], floor = 'oak_planks', north = 'wall', south = 'wall', east = 'wall' } = options;
  const left = x - w / 2 + THICK;
  const back = z + d / 2 - THICK - 1;
  const holeEast = left + STAIR_WIDTH + 0.1;
  const right = x + w / 2 - THICK;
  const front = z - d / 2 + THICK;
  const holeNorth = back - STAIR_LENGTH;
  const inner = d - THICK * 2;
  return [
    groundFloor(options),
    ...walls(options, 0, STOREY, { north, south, east, west: 'wall' }),
    { kind: 'stairs', at: [left + STAIR_WIDTH / 2, 0, back - STAIR_LENGTH / 2], size: [STAIR_WIDTH, UPPER_FLOOR, STAIR_LENGTH], material: 'dark_planks' },
    { kind: 'block', at: [(holeEast + right) / 2, STOREY, z], size: [right - holeEast, SLAB, inner], material: floor, cut: 0.01 },
    { kind: 'block', at: [(left + holeEast) / 2, STOREY, (front + holeNorth) / 2], size: [holeEast - left, SLAB, holeNorth - front], material: floor, cut: 0.01 },
    { kind: 'fence', at: [holeEast + 0.05, UPPER_FLOOR, back - STAIR_LENGTH / 2 + 0.4], turn: 1, length: STAIR_LENGTH },
    { kind: 'ring', at: [x, STOREY - 0.02, z], size: [w + LEDGE * 2, BELT, d + LEDGE * 2], thick: THICK / 2, material: options.trim ?? 'dark_planks' },
    ...corners(options, STOREY * 2 + SLAB),
    ...walls(options, STOREY, STOREY + SLAB, { north: 'window', south: 'window', east: 'window', west: 'window' }),
    ...roofOf(options, STOREY * 2 + SLAB),
  ];
}

export function shift(pieces: Piece[], dx: number, dz: number): Piece[] {
  return pieces.map((piece) => ({ ...piece, at: [piece.at[0] + dx, piece.at[1], piece.at[2] + dz] }));
}
