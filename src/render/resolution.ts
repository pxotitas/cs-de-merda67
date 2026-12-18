/** "auto" acompanha a janela e baixa sozinha se o fps cair. Os outros são largura x altura. */
export const RESOLUTIONS = [
  'auto',
  'janela',
  '1920x1080',
  '1600x900',
  '1440x900',
  '1366x768',
  '1280x720',
  '1024x768',
  '960x600',
  '800x600',
  '640x480',
] as const;
export type Resolution = (typeof RESOLUTIONS)[number];

export interface Viewport {
  /** Pixels realmente desenhados. */
  width: number;
  height: number;
  /** Tamanho na tela, em pixels de CSS. */
  cssWidth: number;
  cssHeight: number;
}

export interface ResolutionOptions {
  resolution: Resolution;
  /** Estica pra preencher, como o 4:3 esticado do CS. Senão, barras pretas. */
  stretch: boolean;
  /** Fator do modo automático. */
  autoScale: number;
  /** Quanto desenhar a mais que a tela, no nível ultra. */
  supersample: number;
}

const MAX_RATIO = 2;
const MAX_SIDE = 4096;

export function computeViewport({ resolution, stretch, autoScale, supersample }: ResolutionOptions): Viewport {
  const window = { cssWidth: innerWidth, cssHeight: innerHeight };
  if (resolution === 'auto' || resolution === 'janela') {
    const ratio = Math.min(Math.min(devicePixelRatio, MAX_RATIO) * supersample * (resolution === 'auto' ? autoScale : 1), MAX_SIDE / Math.max(innerWidth, innerHeight));
    return { width: Math.round(innerWidth * ratio), height: Math.round(innerHeight * ratio), ...window };
  }
  const [width, height] = resolution.split('x').map(Number);
  if (stretch) return { width, height, ...window };
  const fit = Math.min(innerWidth / width, innerHeight / height);
  return { width, height, cssWidth: Math.round(width * fit), cssHeight: Math.round(height * fit) };
}

const SLOW_MS = 1000 / 52;
const STEP = 0.1;
const MIN_SCALE = 0.5;
const WARMUP_MS = 2500;

/** Baixa a resolução automática quando o jogo passa dois segundos seguidos abaixo de ~52 fps. */
export class AutoScale {
  scale = 1;
  private frames = 0;
  private elapsed = 0;
  private slowSeconds = 0;
  private warmup = WARMUP_MS;

  reset(): void {
    this.scale = 1;
    this.restart();
  }

  /** Depois de pausa ou troca de mapa, os primeiros quadros não contam. */
  restart(): void {
    this.warmup = WARMUP_MS;
    this.frames = this.elapsed = this.slowSeconds = 0;
  }

  /** Devolve true quando a escala mudou. */
  track(ms: number): boolean {
    if (this.warmup > 0) {
      this.warmup -= ms;
      return false;
    }
    this.frames++;
    this.elapsed += ms;
    if (this.elapsed < 1000) return false;
    const slow = this.elapsed / this.frames > SLOW_MS;
    this.frames = this.elapsed = 0;
    this.slowSeconds = slow ? this.slowSeconds + 1 : 0;
    if (this.slowSeconds < 2 || this.scale <= MIN_SCALE) return false;
    this.slowSeconds = 0;
    this.scale = Math.max(MIN_SCALE, this.scale - STEP);
    return true;
  }
}
