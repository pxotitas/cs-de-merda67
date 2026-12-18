import type { Piece } from '../pieces';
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
  open?: readonly ('north' | 'south' | 'east' | 'west')[];
}

const THICK = 0.4;
const BASE = 0.06;

function wallPiece(
  side: Exclude<Side, 'wall'>,
  at: readonly [number, number, number],
  turn: 0 | 1,
  length: number,
  height: number,
  material: SolidMaterial,
  trim: SolidMaterial,
): Piece {
  const size = [length, height, THICK] as const;
  switch (side) {
    case 'door':
      return { kind: 'opening', at, turn, size, hole: { width: 1.6, height: 2.4 }, material, trim };
    case 'arch':
      return { kind: 'opening', at, turn, size, hole: { width: 2.6, height: 2.9, round: true }, material };
    case 'window':
      return { kind: 'opening', at, turn, size, hole: { width: 2, height: 1.3, sill: 1.05 }, material, trim };
  }
}

function plainWall(at: readonly [number, number, number], turn: 0 | 1, length: number, height: number, material: SolidMaterial): Piece {
  return { kind: 'block', at, turn, size: [length, height, THICK], material, cut: 0.01 };
}

function walls(house: House, y: number, height: number, sides: Record<'north' | 'south' | 'east' | 'west', Side>): Piece[] {
  const { at: [x, z], size: [w, d], wall, trim = 'dark_planks' } = house;
  const make = (side: Side, px: number, pz: number, turn: 0 | 1, length: number): Piece =>
    side === 'wall'
      ? plainWall([px, y, pz], turn, length, height, wall)
      : wallPiece(side, [px, y, pz], turn, length, height, wall, trim);
  const ex = w / 2 - THICK / 2;
  const ez = d / 2 - THICK / 2;
  return [
    make(sides.north, x, z - ez, 0, w - THICK * 2),
    make(sides.south, x, z + ez, 0, w - THICK * 2),
    make(sides.west, x - ex, z, 1, d),
    make(sides.east, x + ex, z, 1, d),
    ...[-1, 1].flatMap((sx) =>
      [-1, 1].map((sz): Piece => ({
        kind: 'block',
        at: [x + sx * ex, y, z + sz * ez],
        size: [0.55, height + 0.05, 0.55],
        material: trim,
      })),
    ),
  ];
}

function roofOf(house: House, y: number): Piece[] {
  const { at: [x, z], size: [w, d], wall, roof, ridge = 'northSouth', rise = 2.6, roofing = 'roof_tiles', open = [] } = house;
  if (roof === 'gable') {
    const along = ridge === 'northSouth';
    return [
      {
        kind: 'roof',
        at: [x, y, z],
        turn: along ? 0 : 1,
        size: [(along ? w : d) + 1.4, rise, (along ? d : w) + 1.2],
        material: roofing,
        gable: wall,
      },
    ];
  }
  const edges = {
    north: { at: [x, y + 0.3, z - d / 2 + 0.15] as const, size: [w, 0.75, 0.3] as const },
    south: { at: [x, y + 0.3, z + d / 2 - 0.15] as const, size: [w, 0.75, 0.3] as const },
    west: { at: [x - w / 2 + 0.15, y + 0.3, z] as const, size: [0.3, 0.75, d - 0.6] as const },
    east: { at: [x + w / 2 - 0.15, y + 0.3, z] as const, size: [0.3, 0.75, d - 0.6] as const },
  };
  return [
    { kind: 'block', at: [x, y, z], size: [w, 0.3, d], material: wall },
    ...(['north', 'south', 'west', 'east'] as const)
      .filter((side) => !open.includes(side))
      .map((side): Piece => ({ kind: 'block', ...edges[side], material: wall })),
  ];
}

function groundFloor({ at: [x, z], size: [w, d], floor = 'oak_planks' }: House): Piece {
  return { kind: 'block', at: [x, 0, z], size: [w - 0.3, BASE, d - 0.3], material: floor };
}

/** Casa térrea, pronta pra mobiliar. */
export function house(options: House): Piece[] {
  const { height = 3.4, north = 'wall', south = 'wall', east = 'wall', west = 'wall' } = options;
  return [
    groundFloor(options),
    ...walls(options, 0, height, { north, south, east, west }),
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
    ...walls(options, STOREY, STOREY + SLAB, { north: 'window', south: 'window', east: 'window', west: 'window' }),
    ...roofOf(options, STOREY * 2 + SLAB),
  ];
}

export function shift(pieces: Piece[], dx: number, dz: number): Piece[] {
  return pieces.map((piece) => ({ ...piece, at: [piece.at[0] + dx, piece.at[1], piece.at[2] + dz] }));
}
