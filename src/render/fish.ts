import type { BufferGeometry } from 'three';
import { FISH } from '../combat/pets';
import { chamferBox, convex, lathe, projectUv } from '../pieces/geometry';
import { painted } from '../pieces/kit';
import type { Part } from '../pieces/types';
import { mergeParts } from './arenaMeshes';
import type { SolidMaterial } from './materials';
import type { Color } from './palette';

type Vec = [x: number, y: number, z: number];
/** Uma fatia do corpo: onde fica, meia largura, meia altura e quanto sobe. */
type Slice = readonly [z: number, wide: number, tall: number, up?: number];
type Frame = 'parado' | 'direita' | 'esquerda';
const FRAMES: readonly Frame[] = ['parado', 'direita', 'esquerda'];

const BELLY = 0.5;
const PIXELS = 4;

const paint = (color: Color, ...shapes: BufferGeometry[]): Part[] => shapes.map((shape) => ({ geometry: painted(shape, color), material: 'palette' }));
const cloth = (material: SolidMaterial, ...shapes: BufferGeometry[]): Part[] => shapes.map((shape) => ({ geometry: projectUv(shape, PIXELS), material }));

/** Corpo: sólido que passa pelas fatias, da cara (-z) ao rabo. */
const hull = (slices: readonly Slice[], sides = 8): BufferGeometry =>
  convex(slices.flatMap(([z, wide, tall, up = 0]) => Array.from({ length: sides }, (_, i): Vec => {
    const angle = ((i + 0.5) / sides) * Math.PI * 2;
    return [Math.cos(angle) * wide, BELLY + up + Math.sin(angle) * tall, z];
  })));
/** Nadadeira chata, no meio do corpo. Pontos [z, altura a partir da barriga]. */
const fin = (points: readonly (readonly [z: number, y: number])[], thick = 0.035): BufferGeometry =>
  convex(points.flatMap(([z, y]): Vec[] => [[-thick / 2, BELLY + y, z], [thick / 2, BELLY + y, z]]));
const sideFins = (wide: number, z: number, size = 0.15): BufferGeometry[] =>
  [-1, 1].map((s) => convex([[s * wide * 0.8, BELLY, z], [s * wide * 0.8, BELLY - 0.02, z + size * 0.5], [s * (wide + size * 0.8), BELLY - 0.08, z + size], [s * (wide + size * 0.6), BELLY + 0.03, z + size * 0.9], [s * wide * 0.8, BELLY + 0.04, z + 0.03]]));
const tail = (z: number, size = 0.2): BufferGeometry[] => [fin([[z, 0.02], [z, -0.02], [z + size, size], [z + size * 0.7, 0.02]]), fin([[z, 0.02], [z, -0.02], [z + size, -size], [z + size * 0.7, -0.02]])];

/** Olho esbugalhado de cada lado. */
const eyes = (wide: number, z: number, y = 0.06, size = 0.055): Part[] =>
  [-1, 1].flatMap((s) => [
    ...paint('branco', chamferBox(size, size * 2, size * 2, 0.04, s * wide, BELLY + y - size, z)),
    ...paint('preto', chamferBox(size, size, size, 0, s * (wide + size * 0.3), BELLY + y - size * 0.5, z - size * 0.45)),
  ]);
const teeth = (z: number, y: number, count: number, wide: number, up = false): Part[] =>
  paint('branco', ...Array.from({ length: count }, (_, i) => {
    const x = ((i + 0.5) / count - 0.5) * wide * 2;
    const tip = up ? 0.05 : -0.05;
    return convex([[x - 0.018, BELLY + y, z], [x + 0.018, BELLY + y, z], [x, BELLY + y, z + 0.025], [x, BELLY + y + tip, z]]);
  }));
const mouth = (z: number, y: number, wide = 0.05): Part[] => paint('preto', chamferBox(wide * 2, 0.018, 0.02, 0, 0, BELLY + y, z));

const BODIES: Record<(typeof FISH)[number], () => Part[]> = {
  palhaço: () => [
    ...paint('laranja', hull([[-0.3, 0.05, 0.06], [-0.2, 0.12, 0.15], [0, 0.14, 0.19], [0.2, 0.08, 0.12], [0.28, 0.03, 0.06]]), ...tail(0.26), ...sideFins(0.14, -0.06), fin([[-0.1, 0.15], [0.16, 0.1], [0.1, 0.28], [-0.02, 0.29]])),
    ...paint('branco', hull([[-0.16, 0.139, 0.172], [-0.1, 0.147, 0.186]]), hull([[0.06, 0.135, 0.18], [0.11, 0.122, 0.165]])),
    ...eyes(0.1, -0.22), ...mouth(-0.3, -0.03),
  ],
  baiacu: () => [
    ...paint('amarelo', hull([[-0.24, 0.1, 0.1], [-0.14, 0.2, 0.2], [0.04, 0.24, 0.23], [0.18, 0.15, 0.15], [0.25, 0.05, 0.05]], 9), ...tail(0.24, 0.13), ...sideFins(0.23, -0.04, 0.12)),
    ...paint('branco', hull([[-0.15, 0.14, 0.1, -0.09], [0.04, 0.18, 0.13, -0.115], [0.16, 0.1, 0.08, -0.08]])),
    ...paint('bronze', ...Array.from({ length: 12 }, (_, i) => {
      const around = (i / 6) * Math.PI * 2 + (i > 5 ? 0.5 : 0);
      const z = i > 5 ? 0.12 : -0.04;
      const r = i > 5 ? 0.19 : 0.225;
      const [x, y] = [Math.cos(around), Math.sin(around)];
      const at = (reach: number, dx = 0, dz = 0): Vec => [x * reach - y * dx, BELLY + y * reach + x * dx, z + dz];
      return convex([at(r, 0.025), at(r, -0.025), at(r, 0, 0.03), at(r + 0.09)]);
    })),
    ...eyes(0.15, -0.18, 0.08, 0.06), ...paint('rosa', chamferBox(0.08, 0.05, 0.04, 0, 0, BELLY - 0.05, -0.25)),
  ],
  tubarão: () => [
    ...paint('cinza', hull([[-0.42, 0.04, 0.04, 0.04], [-0.28, 0.11, 0.12, 0.02], [-0.02, 0.15, 0.17], [0.24, 0.07, 0.09], [0.36, 0.03, 0.04]]), fin([[-0.08, 0.14], [0.12, 0.12], [0.12, 0.36], [0.08, 0.36]]), fin([[0.34, 0.03], [0.34, -0.03], [0.5, 0.26], [0.46, 0.04]]), fin([[0.34, 0.03], [0.34, -0.03], [0.46, -0.13], [0.44, 0]]), ...sideFins(0.14, -0.08, 0.2)),
    ...paint('branco', hull([[-0.3, 0.085, 0.07, -0.05], [-0.02, 0.12, 0.1, -0.085], [0.2, 0.055, 0.05, -0.05]])),
    ...paint('preto', chamferBox(0.16, 0.05, 0.04, 0, 0, BELLY - 0.07, -0.315)), ...teeth(-0.34, -0.02, 4, 0.07), ...eyes(0.095, -0.28, 0.08, 0.04),
  ],
  espada: () => [
    ...paint('azul', hull([[-0.26, 0.06, 0.07], [-0.12, 0.11, 0.13], [0.06, 0.11, 0.13], [0.28, 0.04, 0.05]]), fin([[-0.12, 0.1], [0.1, 0.1], [0.06, 0.34], [-0.02, 0.36]]), ...tail(0.26, 0.24), ...sideFins(0.11, -0.06, 0.13)),
    ...paint('branco', hull([[-0.2, 0.06, 0.05, -0.05], [0.04, 0.085, 0.07, -0.072], [0.22, 0.04, 0.04, -0.03]])),
    ...paint('ferro', convex([[-0.03, BELLY + 0.03, -0.25], [0.03, BELLY + 0.03, -0.25], [0, BELLY, -0.25], [0, BELLY + 0.035, -0.68]])),
    ...eyes(0.075, -0.2, 0.05, 0.045),
  ],
  sardinha: () => [
    ...paint('ferro', hull([[-0.34, 0.03, 0.04], [-0.2, 0.08, 0.1], [0.08, 0.08, 0.1], [0.3, 0.025, 0.035]]), ...tail(0.28, 0.14), fin([[0, 0.09], [0.12, 0.07], [0.12, 0.17]]), ...sideFins(0.08, -0.14, 0.1)),
    ...paint('tinta azul', hull([[-0.28, 0.045, 0.03, 0.045], [-0.1, 0.07, 0.05, 0.065], [0.22, 0.03, 0.025, 0.035]])),
    ...eyes(0.06, -0.25, 0.02, 0.045), ...mouth(-0.345, -0.015, 0.025),
  ],
  lua: () => [
    ...paint('cinza', hull([[-0.26, 0.04, 0.08], [-0.16, 0.1, 0.23], [0.04, 0.11, 0.29], [0.2, 0.07, 0.25]], 10), fin([[0.02, 0.24], [0.18, 0.22], [0.2, 0.52], [0.12, 0.53]]), fin([[0.2, 0.22], [0.2, -0.22], [0.28, 0.14], [0.28, -0.14]]), ...sideFins(0.1, -0.02, 0.1)),
    ...paint('branco', ...[[0.1, 0.08], [-0.06, 0.16], [0.08, -0.08]].flatMap(([z, y]) => [-1, 1].map((s) => chamferBox(0.02, 0.05, 0.05, 0, s * 0.104, BELLY + y, z)))),
    ...eyes(0.08, -0.17, 0.07, 0.05), ...mouth(-0.265, 0, 0.03),
  ],
  abissal: () => [
    ...paint('roxo escuro', hull([[-0.26, 0.15, 0.13], [-0.14, 0.19, 0.2], [0.06, 0.15, 0.17], [0.24, 0.04, 0.06]]), ...tail(0.22, 0.15), ...sideFins(0.17, -0.02, 0.13)),
    ...paint('preto', chamferBox(0.24, 0.12, 0.04, 0, 0, BELLY - 0.08, -0.262)), ...teeth(-0.285, 0.03, 5, 0.11), ...teeth(-0.285, -0.07, 5, 0.11, true),
    ...paint('lilás', convex([[-0.012, BELLY + 0.18, -0.1], [0.012, BELLY + 0.18, -0.1], [0, BELLY + 0.18, -0.07], [-0.012, BELLY + 0.4, -0.24], [0.012, BELLY + 0.4, -0.24], [0, BELLY + 0.42, -0.21]]), convex([[-0.01, BELLY + 0.4, -0.24], [0.01, BELLY + 0.4, -0.24], [0, BELLY + 0.42, -0.22], [0, BELLY + 0.33, -0.37]])),
    { geometry: projectUv(lathe([[0.02, 0], [0.05, 0.04], [0.02, 0.09]], 6), PIXELS).translate(0, BELLY + 0.26, -0.38), material: 'lantern' },
    ...eyes(0.12, -0.2, 0.12, 0.04),
  ],
  beta: () => [
    ...paint('vermelho', hull([[-0.26, 0.03, 0.05], [-0.14, 0.08, 0.12], [0.04, 0.08, 0.12], [0.18, 0.03, 0.06]])),
    ...paint('violeta', fin([[-0.06, 0.1], [0.16, 0.05], [0.3, 0.36], [0.02, 0.38]]), fin([[-0.02, -0.09], [0.16, -0.05], [0.26, -0.26], [0.1, -0.28]]), fin([[0.16, 0.05], [0.16, -0.05], [0.46, 0.26], [0.52, 0]]), fin([[0.16, 0.05], [0.16, -0.05], [0.46, -0.24], [0.52, 0]]), ...sideFins(0.08, -0.1, 0.12)),
    ...eyes(0.065, -0.18, 0.04, 0.045), ...mouth(-0.265, -0.02, 0.025),
  ],
  cirurgião: () => [
    ...paint('azul', hull([[-0.28, 0.03, 0.05], [-0.16, 0.08, 0.17], [0.04, 0.09, 0.21], [0.2, 0.04, 0.09], [0.27, 0.02, 0.04]]), fin([[-0.12, 0.16], [0.18, 0.08], [0.14, 0.26], [-0.02, 0.29]])),
    ...paint('preto', ...[-1, 1].map((s) => convex([[-0.1, 0.08], [0.02, 0.13], [0.16, 0.05], [0.1, -0.03], [0, 0.03]].flatMap(([z, y]): Vec[] => [[s * 0.06, BELLY + y, z], [s * 0.093, BELLY + y, z]])))),
    ...paint('amarelo', ...tail(0.24, 0.18), ...sideFins(0.085, -0.08, 0.13)),
    ...eyes(0.065, -0.19, 0.06, 0.045), ...mouth(-0.285, -0.01, 0.025),
  ],
  piranha: () => [
    ...paint('grafite', hull([[-0.27, 0.07, 0.09, 0.02], [-0.14, 0.13, 0.2], [0.06, 0.12, 0.19], [0.24, 0.04, 0.06]]), ...tail(0.22, 0.17), fin([[-0.04, 0.18], [0.14, 0.12], [0.12, 0.3]])),
    ...paint('vermelho', hull([[-0.24, 0.085, 0.07, -0.09], [-0.1, 0.115, 0.11, -0.105], [0.1, 0.09, 0.09, -0.09]]), ...sideFins(0.12, -0.06, 0.13)),
    ...teeth(-0.305, -0.06, 5, 0.075, true), ...paint('vermelho', chamferBox(0.17, 0.06, 0.08, 0, 0, BELLY - 0.12, -0.265)), ...eyes(0.1, -0.2, 0.09, 0.045),
  ],
};

/** Lona do tênis de cada um. */
const SHOES: Record<(typeof FISH)[number], SolidMaterial> = {
  palhaço: 'gun_dark', baiacu: 'wool_red', tubarão: 'wool_red', espada: 'plastic_yellow', sardinha: 'gun_dark', lua: 'plastic_orange', abissal: 'wool_white', beta: 'wool_blue', cirurgião: 'wool_red', piranha: 'wool_blue',
};
const LEGS: Record<(typeof FISH)[number], Color> = {
  palhaço: 'laranja', baiacu: 'amarelo', tubarão: 'cinza', espada: 'azul', sardinha: 'ferro', lua: 'cinza', abissal: 'roxo', beta: 'vermelho', cirurgião: 'azul', piranha: 'grafite',
};
const STRIDE = 0.11;
const LIFT = 0.06;
const HIP = 0.08;
const SHOE_SIZE = 1.35;

/** Tênis de lona de cano alto: sola e bico brancos, listra na sola e cadarço. */
function shoe(canvas: SolidMaterial, side: number): Part[] {
  const laces = [0, 1, 2].map((i) => chamferBox(0.06, 0.012, 0.02, 0, 0, 0.078 + i * 0.028, -0.097 + i * 0.018));
  return [
    ...cloth('wool_white', chamferBox(0.1, 0.035, 0.24, 0, 0, 0, -0.04), convex([[-0.048, 0.03, -0.1], [0.048, 0.03, -0.1], [-0.035, 0.03, -0.165], [0.035, 0.03, -0.165], [-0.04, 0.07, -0.095], [0.04, 0.07, -0.095], [0, 0.055, -0.155]]), ...laces),
    ...cloth(canvas === 'wool_white' ? 'wool_red' : 'wool_white', lathe([[0.024, 0], [0.024, 0.006]], 8).rotateZ(Math.PI / 2).translate(side * 0.043 + 0.003, 0.125, 0.015)),
    ...cloth('wool_red', chamferBox(0.104, 0.009, 0.244, 0, 0, 0.018, -0.04)),
    ...cloth(canvas, convex([-0.045, 0.045].flatMap((x): Vec[] => [[x, 0.03, 0.07], [x, 0.03, -0.1], [x, 0.07, -0.098], [x * 0.9, 0.165, -0.035], [x * 0.9, 0.17, 0.065]]))),
  ];
}

function legs(kind: (typeof FISH)[number], frame: Frame): Part[] {
  return [-1, 1].flatMap((side) => {
    const ahead = frame === 'parado' ? 0 : (frame === 'direita') === (side > 0) ? 1 : -1;
    const [z, y] = [-ahead * STRIDE, ahead > 0 ? LIFT : 0];
    const shin = convex([0, 1].flatMap((top): Vec[] => [-1, 1].flatMap((dx) => [-1, 1].map((dz): Vec => [side * HIP + dx * 0.022, top ? BELLY - 0.06 : 0.19 + y, dz * 0.022 + (top ? 0 : z + 0.01)]))));
    return [...shoe(SHOES[kind], side).map(({ geometry, material }) => ({ geometry: geometry.scale(SHOE_SIZE, SHOE_SIZE, SHOE_SIZE).translate(side * HIP, y, z), material })), ...paint(LEGS[kind], shin)];
  });
}

const cache = new Map<string, BufferGeometry>();

/** Cada peixe tem três poses numa malha só cada, então anda em passinhos e custa um desenho. */
export function fishGeometry(index: number, pose: number): BufferGeometry {
  const key = `${index}:${pose}`;
  let geometry = cache.get(key);
  if (!geometry) {
    const kind = FISH[index];
    geometry = mergeParts([...BODIES[kind](), ...legs(kind, FRAMES[pose])]);
    cache.set(key, geometry);
  }
  return geometry;
}
