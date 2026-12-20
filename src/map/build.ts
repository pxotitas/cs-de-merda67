import { collidersOf, type Piece } from '../pieces';
import { opposite } from '../pieces/transform';
import type { Placement } from '../pieces/types';
import type { SolidMaterial } from '../render/materials';
import type { Snack } from '../sim/snacks';
import { house, type House } from './buildings';
import { weaken } from './fragile';
import { bothHalves, bothSnacks, bothSpawns } from './symmetry';
import type { Atmosphere, GameMap } from './types';

type At = readonly [x: number, y: number, z: number];

export function block(at: At, size: At, material: SolidMaterial, cut?: number): Piece {
  return { kind: 'block', at, size, material, ...(cut !== undefined && { cut }) };
}

export const many = <T,>(list: readonly T[], make: (item: T) => Piece): Piece[] => list.map(make);
export const at = (kind: 'barrel' | 'lamp' | 'snowman' | 'coffin' | 'tomb' | 'payphone', ...spots: readonly (readonly [x: number, z: number, y?: number])[]): Piece[] =>
  spots.map(([x, z, y = 0]): Piece => ({ kind, at: [x, y, z] }));
export const crates = (...spots: readonly (readonly [x: number, z: number, size?: number, y?: number])[]): Piece[] =>
  spots.map(([x, z, size = 1, y = 0]): Piece => ({ kind: 'crate', at: [x, y, z], size }));

/** Casa de laje com escada por fora pra subir no telhado. side: 1 põe a escada no leste, -1 no oeste. */
export function terrace({ open = [], ...options }: Omit<House, 'roof'>, side: 1 | -1, steps: SolidMaterial = 'stone'): Piece[] {
  const { at: [x, z], size: [width] } = options;
  const beside = x + side * (width / 2 + 0.9);
  return [
    ...house({ ...options, roof: 'flat', open: [side > 0 ? 'east' : 'west', ...open] }),
    { kind: 'stairs', at: [beside, 0, z + 0.6], size: [1.6, ROOF, 5.4], material: steps },
    block([beside, 0, z - 2.8], [1.6, ROOF, 1.4], steps, 0),
  ];
}

/** Altura da laje de uma casa térrea. */
export const ROOF = 3.7;

/** Muro em volta, só da metade azul. */
function perimeter(x: number, z: number, height: number, material: SolidMaterial): Piece[] {
  return [
    { kind: 'wall', at: [0, 0, z + 0.5], size: [2 * x + 2, height, 1], material, cap: true },
    ...[x + 0.5, -x - 0.5].map((side): Piece => ({ kind: 'wall', at: [side, 0, z / 2], turn: 1, size: [z, height, 1], material, cap: true })),
  ];
}

const POSTER_STEP = 3;
const POSTER_HEIGHT = 1.3;

/** Lugares de quadro no muro de fora que tenham parede atrás e nada na frente. */
function findPosterSpots(pieces: readonly Piece[], x: number, z: number, extra: readonly Placement[]): Placement[] {
  const solid = pieces.flatMap(collidersOf);
  const solidAt = (px: number, py: number, pz: number) =>
    solid.some((c) => px > c.minX && px < c.maxX && py > c.minY && py < c.maxY && pz > c.minZ && pz < c.maxZ);
  const candidates: Placement[] = [...extra];
  for (let d = 3; d < z - 2; d += POSTER_STEP) {
    candidates.push({ at: [x - 0.04, POSTER_HEIGHT, d], turn: 1 }, { at: [-x + 0.04, POSTER_HEIGHT, d], turn: 3 });
  }
  for (let d = -x + 3; d < x - 2; d += POSTER_STEP) candidates.push({ at: [d, POSTER_HEIGHT, z - 0.04] });
  return candidates.filter(({ at: [px, py, pz], turn = 0 }) => {
    const angle = (turn * Math.PI) / 2;
    const [fx, fz] = [-Math.sin(angle), -Math.cos(angle)];
    const [ax, az] = [Math.cos(angle), -Math.sin(angle)];
    return [-0.7, 0, 0.7].every((side) =>
      [0.2, 1.4].every((up) => {
        const [qx, qz] = [px + ax * side, pz + az * side];
        return solidAt(qx - fx * 0.2, py + up, qz - fz * 0.2) && !solidAt(qx + fx * 0.15, py + up, qz + fz * 0.15) && !solidAt(qx + fx * 0.6, py + up, qz + fz * 0.6);
      }),
    );
  });
}

export const AIR: Record<'limpo' | 'quente' | 'frio' | 'sombrio' | 'cidade' | 'mar', Atmosphere> = {
  limpo: { horizon: '#cfe6ee', zenith: '#5fa6dc', sun: '#ffe9c4', sunPower: 2.6, ambient: '#d4ebff', bounce: '#8c7a5c', fog: [60, 170] },
  quente: { horizon: '#f3d9b0', zenith: '#6fa8d0', sun: '#ffd79a', sunPower: 2.7, ambient: '#efe2d0', bounce: '#a87a52', fog: [55, 160] },
  frio: { horizon: '#e4eef6', zenith: '#9dbdd8', sun: '#fff4e0', sunPower: 2.2, ambient: '#dcebff', bounce: '#b4c4d8', fog: [35, 120] },
  sombrio: { horizon: '#8f9a94', zenith: '#4f5f6c', sun: '#d8dcc0', sunPower: 1.5, ambient: '#b4c4c0', bounce: '#59604e', fog: [14, 72] },
  cidade: { horizon: '#d8d4cc', zenith: '#7797b4', sun: '#ffe4c0', sunPower: 2.4, ambient: '#d8dde6', bounce: '#7c7670', fog: [50, 150] },
  mar: { horizon: '#d3eef2', zenith: '#3d94d6', sun: '#fff0cc', sunPower: 2.8, ambient: '#d8f0ff', bounce: '#7fa0a8', fog: [80, 220] },
};

export interface MapPlan {
  id: string;
  name: string;
  about: string;
  /** Metade da largura e metade do comprimento. */
  half: readonly [x: number, z: number];
  ground: SolidMaterial | null;
  wall?: { material: SolidMaterial; height: number };
  /** Metade azul (z > 0). A vermelha é a mesma girada 180°. */
  blue: Piece[];
  /** Peças do meio, que já são iguais dos dois lados. */
  center?: Piece[];
  scenery?: Piece[];
  snacks: Snack[];
  air: Atmosphere;
  /** Onde fica o telão do time azul. */
  screen?: Placement;
  posters?: Placement[];
  indoor?: boolean;
  buzzing?: boolean;
  haunted?: boolean;
  patrol?: GameMap['patrol'];
}

/** Monta um mapa a partir da metade azul: espelha, cerca, e acha lugar pros quadros. */
export function plan({ id, name, about, half: [x, z], ground, wall, blue, center = [], scenery = [], snacks, air, screen, posters = [], indoor, buzzing, haunted, patrol }: MapPlan): GameMap {
  const telao: Piece = { kind: 'picture', size: [3, 2.8], image: 'baldi', frame: 0.18, ...(screen ?? { at: [-x + 0.12, 0.4, z - 5.5], turn: 3 }) };
  const pieces = [...bothHalves([...(wall ? perimeter(x, z, wall.height, wall.material) : []), telao, ...blue]), ...center];
  const solid = weaken(pieces, bothSnacks(snacks));
  const spots = findPosterSpots(pieces, x, z, posters);
  return {
    id,
    name,
    about,
    halfSize: [x, z],
    pieces: solid,
    scenery,
    posterSpots: [...spots, ...spots.map(opposite)],
    snacks: bothSnacks(snacks),
    spawns: bothSpawns([0, -2, 2, -4, 4].map((side) => [side, 0.1, z - 2.5] as const)),
    ground,
    voidY: ground ? -10 : -16,
    atmosphere: air,
    indoor,
    buzzing,
    haunted,
    patrol,
  };
}

/** Laguinho raso com beirada. */
export const pond = (x: number, z: number, w: number, d: number): Piece[] => [
  { kind: 'floor', at: [x, 0, z], size: [w, d], material: 'water' },
  { kind: 'ring', at: [x, 0, z], size: [w + 0.4, 0.35, d + 0.4], thick: 0.5, material: 'stone' },
];

const TILE = 26;
/** Mar em placas, pra neblina fechar aos poucos. Uma placa só ficaria toda da cor dos cantos. */
export function sea(y: number, inside: (x: number, z: number) => boolean = () => true): Piece[] {
  const steps = [-5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5];
  return steps.flatMap((i) => steps.map((j) => [i * TILE, j * TILE] as const)).filter(([x, z]) => inside(x, z)).map(([x, z]) => block([x, y, z], [TILE, 0.4, TILE], 'water', 0.01));
}

/** Coisas em roda, fora do muro. */
export function ring(count: number, x: number, z: number, make: (at: At, i: number) => Piece, start = 0.2): Piece[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + start;
    return make([Math.cos(angle) * x, 0, Math.sin(angle) * z], i);
  });
}
