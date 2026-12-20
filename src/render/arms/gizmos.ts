import { lathe } from '../../pieces/geometry';
import { bar, plate, tube, type Dress } from '../weaponParts';
import type { WeaponModel } from '../weaponModels';

const D = 'gun_dark';
const M = 'gun_metal';
const held = { support: null, muzzle: [0.04, -0.06] } as const;

/** Bugigangas da terceira leva. */
export const GIZMOS: Record<string, WeaponModel> = {
  energetico: {
    ...held,
    parts: () => [
      ['plastic_blue', 0.9, lathe([[0.026, -0.04], [0.03, -0.03], [0.03, 0.09], [0.024, 0.1]], 10, 7)],
      [M, 1.4, lathe([[0.025, 0.099], [0.025, 0.104]], 10, 7), bar(0.012, 0.004, 0.02, 0, 0.107, -0.004)],
      // Raio amarelo, dos dois lados da lata.
      ['plastic_yellow', 1.2, ...[-1, 1].flatMap((s) => [plate(0.004, [[-0.004, 0.08], [0.014, 0.08], [0.004, 0.03], [-0.012, 0.03]], s * 0.03), plate(0.004, [[0.0, 0.042], [0.014, 0.042], [-0.008, -0.015]], s * 0.03)])],
    ],
  },
  'refri-com-menta': {
    ...held,
    parts: () => [
      ['dirt', 0.6, lathe([[0.034, -0.07], [0.038, -0.05], [0.038, 0.06], [0.014, 0.12], [0.014, 0.14]], 9, 7)],
      ['wool_red', 1.1, lathe([[0.0395, -0.015], [0.0395, 0.035]], 9, 7), lathe([[0.017, 0.138], [0.017, 0.158]], 8, 7)],
      ['wool_white', 1.2, lathe([[0.04, 0.005], [0.04, 0.015]], 9, 7), ...[0.17, 0.184, 0.198].map((y) => lathe([[0.012, 0], [0.012, 0.01]], 8, 7).translate(0, y, 0))],
    ],
  },
  berrante: {
    support: null, muzzle: [0.1, -0.34],
    parts: () => [
      ['sandstone', 1.2, lathe([[0.016, 0], [0.026, 0.12]], 9, 7).rotateX(-Math.PI / 2 - 0.2).translate(0, 0, 0.08), lathe([[0.026, 0], [0.042, 0.13]], 9, 7).rotateX(-Math.PI / 2 + 0.12).translate(0, -0.024, -0.034)],
      ['clay', 0.8, lathe([[0.042, 0], [0.066, 0.14]], 9, 7).rotateX(-Math.PI / 2 + 0.5).translate(0, -0.01, -0.16)],
      [D, 0.7, lathe([[0.058, 0], [0.058, 0.004]], 9, 7).rotateX(-Math.PI / 2 + 0.5).translate(0, 0.0605, -0.287)],
      ['hay', 1.1, tube(0.014, 0.07, 0.1, 0), lathe([[0.045, 0], [0.046, 0.016]], 9, 7).rotateX(-Math.PI / 2 + 0.3).translate(0, -0.011, -0.155)],
      ['wool_red', 1, bar(0.01, 0.07, 0.014, 0.02, -0.07, 0), bar(0.01, 0.05, 0.014, -0.014, -0.065, 0.01)],
    ],
  },
  ralo: {
    ...held,
    parts: () => [
      [M, 1.3, lathe([[0.075, 0], [0.08, 0.014], [0.07, 0.024]], 12, 7)],
      [D, 0.6, lathe([[0.06, 0.023], [0.06, 0.027]], 12, 7)],
      [M, 1.2, bar(0.12, 0.006, 0.01, 0, 0.029, 0), bar(0.01, 0.006, 0.12, 0, 0.029, 0)],
      // O que tem lá dentro vaza um pouco.
      ['plastic_blue', 1.4, lathe([[0.008, 0.028], [0.026, 0.07], [0.056, 0.115], [0.06, 0.125]], 9, 7)],
      ['wool_white', 1.5, bar(0.01, 0.01, 0.01, 0.05, 0.08, 0.01), bar(0.008, 0.008, 0.008, -0.06, 0.1, 0.02), bar(0.01, 0.01, 0.01, 0.01, 0.145, -0.04)],
    ],
  },
  atalho: {
    ...held,
    // De quina, pra dar pra ver que é uma porta tanto na mão quanto na foto.
    parts: () => ([
      ['dark_planks', 1.2, bar(0.018, 0.21, 0.016, -0.056, 0.05, 0), bar(0.018, 0.21, 0.016, 0.056, 0.05, 0), bar(0.13, 0.018, 0.016, 0, 0.158, 0)],
      ['plastic_orange', 1.1, bar(0.094, 0.2, 0.01, 0, 0.05, 0)],
      ['plastic_orange', 0.8, ...[0.095, 0.005].map((y) => bar(0.066, 0.07, 0.014, 0, y, 0))],
      ['plastic_yellow', 1.3, bar(0.012, 0.012, 0.03, 0.036, 0.05, 0)],
    ] satisfies Dress[]).map(([material, tint, ...shapes]): Dress => [material, tint, ...shapes.map((shape) => shape.rotateY(Math.PI / 3.5))]),
  },
};
