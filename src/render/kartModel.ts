import type { BufferGeometry } from 'three';
import { chamferBox, lathe } from '../pieces/geometry';
import { painted } from '../pieces/kit';
import type { Part } from '../pieces/types';
import { mergeParts } from './arenaMeshes';
import type { Color } from './palette';

/** Uma cor por corredor. */
export const KART_PAINTS: readonly Color[] = ['vermelho', 'azul', 'amarelo', 'verde', 'rosa', 'laranja', 'violeta', 'branco', 'tela', 'verde-oliva'];

const solid = (color: Color, ...shapes: readonly BufferGeometry[]): Part[] => shapes.map((geometry) => ({ geometry: painted(geometry, color), material: 'palette' }));

const wheel = (x: number, z: number, radius: number, wide: number): BufferGeometry =>
  lathe([[radius * 0.8, -wide / 2], [radius, -wide * 0.3], [radius, wide * 0.3], [radius * 0.8, wide / 2]], 9).rotateZ(Math.PI / 2).translate(x, radius, z);
const hub = (x: number, z: number, radius: number, wide: number): BufferGeometry => lathe([[radius * 0.45, -wide / 2 - 0.01], [radius * 0.45, wide / 2 + 0.01]], 6).rotateZ(Math.PI / 2).translate(x, radius, z);

/** Carrinho de rolimã que deu certo: caixote pintado, para-choque, banco e escapamento. Frente pra -z. */
export function kartGeometry(paint: Color): BufferGeometry {
  const wheels = [[-0.62, -0.72, 0.24, 0.22], [0.62, -0.72, 0.24, 0.22], [-0.64, 0.66, 0.3, 0.3], [0.64, 0.66, 0.3, 0.3]] as const;
  return mergeParts([
    ...solid(paint, chamferBox(0.86, 0.2, 1.9, 0.06, 0, 0.16), chamferBox(0.66, 0.2, 0.62, 0.08, 0, 0.3, -0.72), chamferBox(0.22, 0.24, 0.9, 0.05, -0.48, 0.2, 0.08), chamferBox(0.22, 0.24, 0.9, 0.05, 0.48, 0.2, 0.08)),
    ...solid('grafite', chamferBox(1.1, 0.12, 0.14, 0.04, 0, 0.2, -1.06), chamferBox(1.0, 0.12, 0.14, 0.04, 0, 0.26, 1.0), chamferBox(0.6, 0.5, 0.12, 0.04, 0, 0.34, 0.5), chamferBox(0.56, 0.08, 0.5, 0.03, 0, 0.32, 0.22)),
    ...solid('ferro', lathe([[0.07, 0], [0.09, 0.4]], 7).rotateX(Math.PI / 2 - 0.3).translate(-0.24, 0.42, 0.8), lathe([[0.07, 0], [0.09, 0.4]], 7).rotateX(Math.PI / 2 - 0.3).translate(0.24, 0.42, 0.8)),
    ...solid('preto', ...wheels.map(([x, z, radius, wide]) => wheel(x, z, radius, wide)), lathe([[0.17, -0.02], [0.17, 0.02]], 9).rotateX(1.05).translate(0, 0.72, -0.44)),
    ...solid('ferro', lathe([[0.035, 0], [0.035, 0.44]], 6).rotateX(1.05).translate(0, 0.5, -0.82)),
    ...solid('branco', ...wheels.map(([x, z, radius, wide]) => hub(x, z, radius, wide)), chamferBox(0.34, 0.02, 0.34, 0.01, 0, 0.5, -0.72)),
  ]);
}

/** Fogo do escapamento. Cresce e treme por fora. */
export const flameGeometry = (): BufferGeometry => mergeParts([-0.24, 0.24].map((x): Part => ({ geometry: lathe([[0.11, 0], [0.08, 0.25], [0.01, 0.75]], 6).rotateX(Math.PI / 2 - 0.12).translate(x, 0.5, 1.15), material: 'lantern' })));
/** Faísca dos pneus de trás, derrapando. */
export const sparkGeometry = (): BufferGeometry => mergeParts([-0.66, 0.66].map((x): Part => ({ geometry: lathe([[0.16, 0], [0.02, 0.4]], 4).rotateX(Math.PI / 2).translate(x, 0.12, 0.9), material: 'lantern' })));
/** Auréola de quem tá invencível. */
export const haloGeometry = (): BufferGeometry =>
  mergeParts(Array.from({ length: 8 }, (_, i): Part => {
    const angle = (i / 8) * Math.PI * 2;
    return { geometry: chamferBox(0.16, 0.16, 0.16, 0.04).rotateY(angle).translate(Math.cos(angle) * 1.25, 0.7 + (i % 2) * 0.5, Math.sin(angle) * 1.25), material: 'lantern' };
  }));
