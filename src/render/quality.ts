import type { Detail } from './assets';

export const GRAPHICS = ['baixo', 'médio', 'alto', 'ultra'] as const;
export type Graphics = (typeof GRAPHICS)[number];

export interface Quality {
  /** Texturas de 64 pixels no lugar das de 16. */
  detail: Detail;
  /** Lado do mapa de sombra, em pixels. */
  shadowSize: number;
  /** Amostras por pixel na borda da sombra: 1 é dura, mais que isso é macia. */
  shadowTaps: 1 | 4 | 9;
  /** Nitidez da textura vista de lado. */
  anisotropy: number;
  /** Desenha maior que a tela e reduz, pra tirar serrilhado. */
  supersample: number;
  /** Mato e flores balançam. */
  wind: boolean;
}

export const QUALITY: Record<Graphics, Quality> = {
  baixo: { detail: 'normal', shadowSize: 1024, shadowTaps: 1, anisotropy: 1, supersample: 1, wind: false },
  médio: { detail: 'hd', shadowSize: 2048, shadowTaps: 4, anisotropy: 4, supersample: 1, wind: false },
  alto: { detail: 'hd', shadowSize: 4096, shadowTaps: 4, anisotropy: 8, supersample: 1, wind: true },
  ultra: { detail: 'hd', shadowSize: 4096, shadowTaps: 9, anisotropy: 16, supersample: 1.5, wind: true },
};
