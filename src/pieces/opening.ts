import { ExtrudeGeometry, Path, Shape } from 'three';
import type { SolidMaterial } from '../render/materials';
import type { Collider } from '../sim/types';
import { box, projectUv } from './geometry';
import { archStones, brick, CAP, capstone, isWood, plinth, stoneFor, RELIEF } from './masonry';
import type { Part, PieceKind, Placement, Size } from './types';

const ARCH_STEPS = 5;
/** O arco só começa a fechar acima disso, pra ninguém de pé enfiar a cabeça na curva. */
const HEADROOM = 1.95;
const FRAME = 0.18;
/** A moldura entra um pouco no vão, pra tampar a emenda com a parede. */
const FRAME_LAP = 0.03;
/** lap encosta a folha na moldura, pra não sobrar uma fresta de parede. */
const SHUTTER = { width: 0.62, thick: 0.07, lap: FRAME_LAP + 0.01 };

function archRise({ width, height }: Opening['hole']): number {
  return Math.max(0.2, Math.min(width / 2, height - HEADROOM));
}

/** Parede com um vão: arco, porta ou janela (quando sill > 0). */
export interface Opening extends Placement {
  kind: 'opening';
  size: Size;
  hole: { width: number; height: number; sill?: number; round?: boolean };
  material: SolidMaterial;
  trim?: SolidMaterial;
  /** Parede de andar de cima: sem rodapé. */
  raised?: boolean;
  /** Pedra por cima, pra muro sem telhado. */
  cap?: boolean;
}

/** Batentes, verga e, na janela, peitoril com apoio. */
function frame({ size: [w, , d], hole, material, trim }: Opening): Part[] {
  if (!trim) return [];
  const half = hole.width / 2;
  const sill = hole.sill ?? 0;
  const deep = d + RELIEF * 2 + 0.04;
  const post = half + FRAME / 2 - FRAME_LAP;
  const top = sill + hole.height;
  const parts = [
    ...[-1, 1].map((side) => brick(trim, FRAME, hole.height, deep, side * post, sill)),
    brick(trim, hole.width + FRAME * 3, FRAME + 0.04, deep + 0.06, 0, top - FRAME_LAP),
  ];
  if (sill === 0) return [...parts, brick(stoneFor(material), hole.width, 0.05, d + 0.24)];
  parts.push(brick(trim, hole.width + FRAME * 3, 0.12, deep + 0.16, 0, sill - 0.12 + FRAME_LAP));
  const room = (w - hole.width) / 2 - FRAME * 1.5;
  if (!isWood(trim) || isWood(material) || room < SHUTTER.width) return parts;
  return [...parts, ...shutters(trim, half, sill, hole.height, d)];
}

/** Folhas abertas contra a parede, dos dois lados dela. */
function shutters(trim: SolidMaterial, half: number, sill: number, height: number, depth: number): Part[] {
  const { width, thick, lap } = SHUTTER;
  const face = depth / 2 + thick / 2;
  return [-1, 1].flatMap((side) => {
    const x = side * (half + FRAME - lap + width / 2);
    return [-1, 1].flatMap((front) => [
      brick(trim, width, height, thick, x, sill, front * face),
      ...[0.18, 0.72].map((up) => brick('oak_planks', width, 0.1, 0.03, x, sill + height * up, front * (face + thick / 2))),
    ]);
  });
}

export const opening: PieceKind<Opening> = {
  colliders: ({ size: [w, h, d], hole }) => {
    const side = (w - hole.width) / 2;
    const offset = (hole.width + side) / 2;
    const sill = hole.sill ?? 0;
    const top = sill + hole.height;
    const parts: Collider[] = [box(side, h, d, -offset), box(side, h, d, offset)];
    if (top < h) parts.push(box(hole.width, h - top, d, 0, top));
    if (sill > 0) parts.push(box(hole.width, sill, d));
    if (hole.round) {
      const half = hole.width / 2;
      const rise = archRise(hole);
      for (let i = 0; i < ARCH_STEPS; i++) {
        // Do meio pra fora, cada fatia desce até o ponto mais baixo da curva nela.
        const inner = (half * (i + 1)) / (ARCH_STEPS + 1);
        const outer = (half * (i + 2)) / (ARCH_STEPS + 1);
        const bottom = top - rise + rise * Math.sqrt(1 - (inner / half) ** 2);
        for (const side of [-1, 1]) {
          parts.push(box(outer - inner, top - bottom, d, (side * (inner + outer)) / 2, bottom));
        }
      }
    }
    return parts;
  },
  build: (piece) => {
    const { size: [w, full, d], hole, material, cap } = piece;
    const h = cap ? full - CAP : full;
    const half = hole.width / 2;
    const sill = hole.sill ?? 0;
    const top = sill + hole.height;
    const rise = hole.round ? archRise(hole) : 0;
    const shape = new Shape();
    shape.moveTo(-w / 2, 0).lineTo(w / 2, 0).lineTo(w / 2, h).lineTo(-w / 2, h).closePath();
    const cut = new Path();
    const bottom = sill > 0 ? sill : 0.001;
    cut.moveTo(-half, bottom);
    if (hole.round) {
      for (let i = 0; i <= 7; i++) {
        const a = Math.PI - (i / 7) * Math.PI;
        cut.lineTo(Math.cos(a) * half, top - rise + Math.sin(a) * rise);
      }
    } else {
      cut.lineTo(-half, top).lineTo(half, top);
    }
    cut.lineTo(half, bottom).closePath();
    shape.holes.push(cut);

    const wall = new ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 1 });
    wall.translate(0, 0, -d / 2);
    return [
      { geometry: projectUv(wall), material },
      ...(hole.round ? archStones(material, half, rise, top - rise, d) : []),
      ...frame(piece),
      ...(cap ? [capstone(material, w, full, d)] : []),
      ...(piece.raised ? [] : plinth(material, w, d, sill > 0 ? 0 : hole.width)),
    ];
  },
};
