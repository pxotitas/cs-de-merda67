import { collidersOf, type Piece } from '../pieces';
import { blockCut } from '../pieces/block';
import { DEFAULT_CUT } from '../pieces/geometry';
import type { Collider } from '../sim/types';

const CELL = 4;
const NUDGE = 0.02;
/** Distância da aresta em que o teste começa, pra não decidir em cima dela. */
const EDGE = 0.01;
const SPACING = 0.5;
const MAX_STEPS = 10;

/** Peças cujos colliders são blocos cheios e opacos, sem frestas. */
const FILLED: Piece['kind'][] = ['block', 'crate', 'opening', 'wall'];

/** Um bloco cheio e quanto as quinas dele são cortadas. */
interface Filled extends Collider {
  cut: number;
}

type Vec = readonly [number, number, number];

/** Descobre quais triângulos estão tampados por outras peças ou enterrados no chão. */
export class HiddenFaces {
  private readonly cells = new Map<number, Filled[]>();

  constructor(
    pieces: readonly Piece[],
    private readonly hasGround: boolean,
  ) {
    for (const piece of pieces) {
      if (!FILLED.includes(piece.kind)) continue;
      const cut = piece.kind === 'opening' || piece.kind === 'wall' ? 0 : piece.kind === 'block' ? blockCut(piece) : DEFAULT_CUT;
      for (const c of collidersOf(piece)) this.insert({ ...c, cut });
    }
  }

  private insert(c: Filled): void {
    for (let i = Math.floor(c.minX / CELL); i <= Math.floor(c.maxX / CELL); i++) {
      for (let j = Math.floor(c.minZ / CELL); j <= Math.floor(c.maxZ / CELL); j++) {
        const key = (i + 512) * 1024 + j + 512;
        const cell = this.cells.get(key);
        if (cell) cell.push(c);
        else this.cells.set(key, [c]);
      }
    }
  }

  private covered(x: number, y: number, z: number): boolean {
    if (this.hasGround && y < 0) return true;
    const cell = this.cells.get((Math.floor(x / CELL) + 512) * 1024 + Math.floor(z / CELL) + 512);
    if (!cell) return false;
    for (const c of cell) {
      const dx = Math.min(x - c.minX, c.maxX - x);
      const dy = Math.min(y - c.minY, c.maxY - y);
      const dz = Math.min(z - c.minZ, c.maxZ - z);
      if (dx <= 0 || dy <= 0 || dz <= 0) continue;
      // Perto de uma quina cortada sobra uma fresta por onde daria pra ver.
      if (dx + dy > c.cut && dx + dz > c.cut && dy + dz > c.cut) return true;
    }
    return false;
  }

  /** Testa uma grade de pontos logo à frente da face. Um ponto livre já basta pra manter. */
  isHidden(a: Vec, b: Vec, c: Vec, normal: Vec): boolean {
    const longest = Math.sqrt(Math.max(distance2(a, b), distance2(b, c), distance2(c, a)));
    const inset = Math.min(0.1, EDGE / longest);
    const steps = Math.min(MAX_STEPS, Math.max(2, Math.ceil(longest / SPACING)));
    for (let i = 0; i <= steps; i++) {
      for (let j = 0; j <= steps - i; j++) {
        const u = (i / steps) * (1 - 3 * inset) + inset;
        const v = (j / steps) * (1 - 3 * inset) + inset;
        const w = 1 - u - v;
        const at = (k: 0 | 1 | 2) => a[k] * u + b[k] * v + c[k] * w + normal[k] * NUDGE;
        if (!this.covered(at(0), at(1), at(2))) return false;
      }
    }
    return true;
  }
}

function distance2(a: Vec, b: Vec): number {
  return (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;
}
