import { CHARACTERS } from '../sim/characters';
import type { Bone } from './characterModel';

/** Cores chapadas das fantasias, numa camada só junto das roupas. */
export const PALETTE = {
  papelão: '#b98a56', fita: '#e8d9a8', preto: '#1c1a1e', branco: '#f4f1ea', roxo: '#4b2f63', lilás: '#8e63b0', pele: '#d9c9b8',
  crosta: '#b06a2c', miolo: '#f3dda4', laranja: '#f2701c', cinza: '#b9c0c6', vermelho: '#c62f2b', verde: '#3f9d4a', amarelo: '#ffd21f', rosa: '#ff86b4', azul: '#3a78d8',
} as const;
export const PALETTE_COLUMNS = 4;

type Vec = readonly [x: number, y: number, z: number];
/** Caixa presa num osso: tamanho, centro da base e cor. A frente é -z. */
export type Prop = readonly [bone: Bone, size: Vec, at: Vec, color: keyof typeof PALETTE];

export interface Troll {
  /** Roupa usada por baixo. */
  skin: number;
  scale?: Partial<Record<Bone, Vec>>;
  /** Partes do corpo que a fantasia substitui. */
  hide?: readonly Bone[];
  props?: readonly Prop[];
}

const eyes = (y: number, z: number, apart = 0.11, size = 0.09): Prop[] =>
  [-apart, apart].flatMap((x): Prop[] => [
    ['head', [size * 1.5, size * 1.6, 0.02], [x, y, z], 'branco'],
    ['head', [size * 0.75, size * 0.8, 0.03], [x, y + size * 0.3, z - 0.01], 'preto'],
  ]);

/** Cabeça e corpo mudam só por fora: o lugar de acertar é o mesmo de todo mundo. */
const LOOKS: Record<string, Troll> = {
  cabeção: { skin: 2, scale: { head: [2, 2, 2] } },
  cabecinha: { skin: 9, scale: { head: [0.42, 0.42, 0.42], torso: [1.15, 1, 1.15] } },
  bombado: { skin: 5, scale: { armLeft: [2, 1, 2], armRight: [2, 1, 2], torso: [1.35, 1.05, 1.3], legLeft: [0.65, 1, 0.65], legRight: [0.65, 1, 0.65], head: [0.75, 0.75, 0.75] } },
  palito: { skin: 16, scale: { armLeft: [0.35, 1, 0.35], armRight: [0.35, 1, 0.35], legLeft: [0.35, 1, 0.35], legRight: [0.35, 1, 0.35], torso: [0.5, 1, 0.5], head: [1.25, 1.25, 1.25] } },
  'caixa de papelão': {
    skin: 1,
    hide: ['head'],
    props: [
      ['head', [0.66, 0.58, 0.62], [0, 0, 0], 'papelão'],
      ['head', [0.1, 0.585, 0.63], [0, 0, 0], 'fita'],
      ['head', [0.13, 0.1, 0.02], [-0.15, 0.3, -0.31], 'preto'],
      ['head', [0.13, 0.1, 0.02], [0.15, 0.3, -0.31], 'preto'],
      ['head', [0.3, 0.05, 0.02], [0, 0.13, -0.31], 'preto'],
      ['head', [0.3, 0.02, 0.26], [-0.3, 0.57, 0], 'papelão'],
    ],
  },
  'ovelha emo': {
    skin: 4,
    hide: ['head'],
    props: [
      ['torso', [0.74, 0.5, 0.62], [0, 0.04, 0.02], 'roxo'],
      ['torso', [0.6, 0.62, 0.7], [0, 0, 0.02], 'roxo'],
      ['head', [0.4, 0.44, 0.5], [0, 0, -0.06], 'pele'],
      ['head', [0.56, 0.24, 0.5], [0, 0.34, 0.04], 'roxo'],
      ['head', [0.52, 0.4, 0.16], [0, 0.06, 0.22], 'roxo'],
      ['head', [0.28, 0.36, 0.06], [-0.1, 0.16, -0.32], 'lilás'],
      ['head', [0.12, 0.14, 0.02], [0.11, 0.22, -0.315], 'branco'],
      ['head', [0.06, 0.08, 0.03], [0.11, 0.23, -0.32], 'lilás'],
      ['head', [0.14, 0.09, 0.2], [0.28, 0.24, 0], 'pele'],
      ['head', [0.14, 0.09, 0.2], [-0.28, 0.24, 0], 'pele'],
    ],
  },
  'pão de forma': {
    skin: 12,
    hide: ['head'],
    props: [
      ['head', [0.7, 0.62, 0.26], [0, 0, 0], 'crosta'],
      ['head', [0.6, 0.52, 0.28], [0, 0.05, 0], 'miolo'],
      ['head', [0.8, 0.22, 0.26], [0, 0.46, 0], 'crosta'],
      ...eyes(0.28, -0.145),
      ['head', [0.2, 0.05, 0.02], [0, 0.15, -0.145], 'vermelho'],
    ],
  },
  cone: {
    skin: 9,
    hide: ['head'],
    props: [
      ['head', [0.7, 0.07, 0.7], [0, 0, 0], 'laranja'],
      ['head', [0.48, 0.2, 0.48], [0, 0.07, 0], 'laranja'],
      ['head', [0.37, 0.16, 0.37], [0, 0.27, 0], 'branco'],
      ['head', [0.26, 0.18, 0.26], [0, 0.43, 0], 'laranja'],
      ['head', [0.14, 0.14, 0.14], [0, 0.61, 0], 'laranja'],
      ...eyes(0.11, -0.245, 0.09, 0.07),
    ],
  },
  geladeira: {
    skin: 6,
    props: [
      ['torso', [0.78, 0.82, 0.58], [0, -0.16, 0.02], 'branco'],
      ['torso', [0.8, 0.02, 0.6], [0, 0.36, 0.02], 'cinza'],
      ['torso', [0.05, 0.22, 0.05], [-0.31, 0.4, -0.29], 'cinza'],
      ['torso', [0.05, 0.3, 0.05], [-0.31, 0, -0.29], 'cinza'],
      ['torso', [0.09, 0.09, 0.02], [0.12, 0.45, -0.28], 'vermelho'],
      ['torso', [0.09, 0.09, 0.02], [0.24, 0.1, -0.28], 'amarelo'],
      ['torso', [0.16, 0.2, 0.02], [0.06, 0.08, -0.28], 'rosa'],
    ],
  },
  televisão: {
    skin: 17,
    hide: ['head'],
    props: [
      ['head', [0.74, 0.56, 0.46], [0, 0, 0.02], 'preto'],
      ['head', [0.46, 0.4, 0.03], [-0.08, 0.08, -0.215], 'azul'],
      ['head', [0.1, 0.14, 0.04], [-0.18, 0.24, -0.225], 'branco'],
      ['head', [0.1, 0.14, 0.04], [0.02, 0.24, -0.225], 'branco'],
      ['head', [0.28, 0.05, 0.04], [-0.08, 0.14, -0.225], 'branco'],
      ['head', [0.07, 0.07, 0.05], [0.28, 0.36, -0.22], 'cinza'],
      ['head', [0.07, 0.07, 0.05], [0.28, 0.24, -0.22], 'cinza'],
      ['head', [0.03, 0.3, 0.03], [-0.16, 0.56, 0], 'cinza'],
      ['head', [0.03, 0.36, 0.03], [0.14, 0.56, 0], 'cinza'],
    ],
  },
};

export function trollOf(character: number): Troll | undefined {
  return LOOKS[CHARACTERS[character]];
}
