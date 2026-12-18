import { Float32BufferAttribute, type BufferGeometry } from 'three';

const SHADE_HEIGHT = 1.4;

/** Grava a cor dos vértices: escurece perto da base e aplica o tom da peça. */
export function paint(geometry: BufferGeometry, tint: number, baseY: number | null): void {
  const pos = geometry.getAttribute('position');
  const colors = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const t = baseY === null ? 1 : Math.min(1, Math.max(0, (pos.getY(i) - baseY) / SHADE_HEIGHT));
    colors.fill(tint * (0.68 + 0.32 * t), i * 3, i * 3 + 3);
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
}
