import { describe, expect, it } from 'vitest';
import { collidersOf, partsOf, type Piece } from '../src/pieces';
import { isFree } from '../src/sim/collision';
import { PLAYER } from '../src/sim/config';
import { traceWorld } from '../src/sim/hitscan';
import { splitColliders } from '../src/sim/world';

/** Uma peça de cada, como aparece nos mapas. O gol fica de fora: a rede é de atravessar. */
const at = [0, 0, 0] as const;
const PIECES: Piece[] = [
  { kind: 'awning', at: [0, 3, 0], size: [5, 3], cloth: 'wool_red' },
  { kind: 'awning', at: [0, 3, 0], size: [5, 3], cloth: 'wool_red', legs: true },
  { kind: 'barrel', at },
  { kind: 'barTable', at },
  ...(['sedan', 'taxi', 'jipe', 'kombi'] as const).map((model): Piece => ({ kind: 'car', at, model })),
  ...(['cone', 'abobora', 'pinheiro', 'pinheiro-torto', 'treno', 'rena', 'presente', 'catapulta', 'balista', 'barco', 'bau', 'boia', 'sofa', 'privada', 'fogueira', 'barreira', 'obelisco'] as const).map((model): Piece => ({ kind: 'prop', at, model })),
  { kind: 'snowman', at },
  { kind: 'parasol', at, cloth: 'wool_red' },
  { kind: 'cannon', at },
  { kind: 'coffin', at },
  { kind: 'flag', at, cloth: 'wool_blue' },
  { kind: 'chair', at },
  { kind: 'dish', at },
  { kind: 'payphone', at },
  { kind: 'pole', at, wires: 6 },
  { kind: 'waterTank', at },
  { kind: 'waterTank', at, legs: 2.2 },
  { kind: 'bench', at },
  { kind: 'capstone', at, size: [3, 2, 3], material: 'gold' },
  { kind: 'column', at, height: 4, material: 'sandstone' },
  { kind: 'column', at, height: 2, material: 'sandstone', broken: true },
  { kind: 'container', at, paint: 'wool_blue' },
  { kind: 'tank', at },
  ...[0, 1, 2, 3, 4, 5, 6, 7].map((x): Piece => ({ kind: 'tomb', at: [x, 0, 0] })),
  { kind: 'bed', at, cloth: 'wool_red' },
  { kind: 'block', at, size: [3, 2, 1], material: 'stone' },
  { kind: 'bridge', at, size: [2, 6] },
  { kind: 'bridge', at, size: [2, 6], rise: 1 },
  { kind: 'corner', at, height: 3.4, material: 'dark_planks' },
  { kind: 'corner', at, height: 6, material: 'stone' },
  { kind: 'deck', at, size: [8, 1.4, 4] },
  { kind: 'ring', at, size: [6, 0.8, 7], thick: 0.3, material: 'stone', open: ['east'] },
  { kind: 'wall', at, size: [5, 3.4, 0.4], material: 'plaster' },
  { kind: 'wall', at, size: [5, 4, 1], material: 'stone_bricks', cap: true },
  { kind: 'stairs', at, size: [2, 2, 4], material: 'oak_planks', smooth: true },
  { kind: 'building', at, size: [9, 12, 9], material: 'stone' },
  { kind: 'cart', at, load: 'hay' },
  { kind: 'crate', at, size: 1.2 },
  { kind: 'fragile', look: 'caixote', at, size: [1, 1, 1] },
  { kind: 'fragile', look: 'vidro', at, size: [2, 1.3, 0.06] },
  { kind: 'fence', at, length: 4 },
  { kind: 'fountain', at },
  { kind: 'hay', at },
  { kind: 'lamp', at },
  { kind: 'opening', at, size: [5, 4.4, 1.2], hole: { width: 3, height: 3.2, round: true }, material: 'stone' },
  { kind: 'opening', at, size: [4, 3.8, 1], hole: { width: 2.4, height: 2.8, round: true }, material: 'stone' },
  { kind: 'opening', at, size: [6, 3.4, 0.4], hole: { width: 2, height: 1.3, sill: 1 }, material: 'plaster', trim: 'dark_planks' },
  { kind: 'picture', at, size: [3, 2.8], image: 'baldi', frame: 0.18 },
  { kind: 'pot', at },
  { kind: 'ramp', at, size: [7, 6.5, 12], material: 'wool_blue' },
  { kind: 'rock', at, size: [1.9, 1.2, 1.6] },
  { kind: 'roof', at: [0, 3, 0], size: [8.4, 2.7, 8.2], material: 'roof_tiles', gable: 'plaster' },
  { kind: 'sandbags', at, length: 3.1 },
  { kind: 'shelf', at },
  { kind: 'stairs', at, size: [3, 2, 3], material: 'stone' },
  { kind: 'stall', at, width: 3.5, cloth: 'wool_red' },
  { kind: 'table', at, stools: true },
  { kind: 'tower', at, height: 6 },
  { kind: 'well', at, stone: 'cobblestone' },
];

const CLEARANCE = 0.04;
const EYES = [
  { eye: PLAYER.height - PLAYER.eyeBelowTop, height: PLAYER.height },
  { eye: PLAYER.crouchHeight - PLAYER.eyeBelowTop, height: PLAYER.crouchHeight },
];

/** Pontos onde a câmera ficaria colada ou dentro da peça, sem nenhuma colisão segurando. */
function leaks(piece: Piece): string[] {
  const { solid, surf } = splitColliders([
    { minX: -50, maxX: 50, minY: -5, maxY: 0, minZ: -50, maxZ: 50 },
    ...collidersOf(piece),
  ]);
  const world = [...solid, ...surf];
  const found = new Set<string>();
  for (const { geometry, material } of partsOf(piece)) {
    const p = geometry.getAttribute('position');
    const n = geometry.getAttribute('normal');
    for (let i = 0; i < p.count; i += 3) {
      for (const [u, v] of [[0.33, 0.33], [0.1, 0.1], [0.8, 0.1], [0.1, 0.8], [0.45, 0.45], [0.1, 0.45], [0.45, 0.1]]) {
        const w = 1 - u - v;
        const x = p.getX(i) * u + p.getX(i + 1) * v + p.getX(i + 2) * w + n.getX(i) * CLEARANCE;
        const y = p.getY(i) * u + p.getY(i + 1) * v + p.getY(i + 2) * w + n.getY(i) * CLEARANCE;
        const z = p.getZ(i) * u + p.getZ(i + 1) * v + p.getZ(i + 2) * w + n.getZ(i) * CLEARANCE;
        for (const { eye, height } of EYES) {
          if (y - eye < 0 || !isFree(world, x, y - eye, z, height)) continue;
          found.add(`${material} ${x.toFixed(1)} ${y.toFixed(1)} ${z.toFixed(1)}`);
        }
      }
    }
  }
  return [...found];
}

describe('a câmera não entra em nenhuma peça', () => {
  it.each(PIECES.map((piece, i) => [`${piece.kind} ${i}`, piece] as const))('%s', (_, piece) => {
    expect(leaks(piece)).toEqual([]);
  });
});

describe('vão é vão', () => {
  const free = (piece: Piece, x: number, y: number, z: number, dx: number, dz: number) =>
    traceWorld(splitColliders(collidersOf(piece)), { x, y, z, dx, dy: 0, dz }, 12) === 12;

  it('dá pra atravessar a rede do gol, e a trave segura', () => {
    const goal: Piece = { kind: 'goal', at };
    expect(isFree(splitColliders(collidersOf(goal)).solid, 0, 0, 1.6, PLAYER.height)).toBe(true);
    expect(free(goal, 1, 1, -5, 0, 1)).toBe(true);
    expect(free(goal, 3, 1, -5, 0, 1)).toBe(false);
  });

  it.each(['sedan', 'taxi', 'jipe', 'kombi'] as const)('%s: o tiro passa rente à lataria e por cima do capô', (model) => {
    const car: Piece = { kind: 'car', at, model };
    expect(free(car, 0, 1, -5, 0, 1)).toBe(false);
    // Atrás do retrovisor só tem ar.
    expect(free(car, 0.96, 1.1, 1, 0, 1)).toBe(true);
    expect(free(car, -5, 1.45, -2, 1, 0)).toBe(true);
  });
});
