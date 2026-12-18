/** Parte da API que o TypeScript ainda não conhece. */
interface Keyboard {
  lock?(keys: string[]): Promise<void>;
  unlock?(): void;
}

type Orientation = ScreenOrientation & { lock?(to: 'landscape'): Promise<void> };

const { keyboard } = navigator as Navigator & { keyboard?: Keyboard };

export const canFullscreen = document.fullscreenEnabled;
/** Sem isto (Firefox e Safari) o Esc sempre sai da tela cheia, e a página não tem como impedir. */
export const canHoldEscape = typeof keyboard?.lock === 'function';

export function isFullscreen(): boolean {
  return document.fullscreenElement !== null;
}

export async function setFullscreen(on: boolean): Promise<void> {
  if (on === isFullscreen()) return;
  if (!on) {
    keyboard?.unlock?.();
    await document.exitFullscreen();
    return;
  }
  await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  // Só o Esc. Pedir qualquer outra tecla desliga volume, brilho e atalhos do sistema no Wayland.
  await keyboard?.lock?.(['Escape']).catch(() => undefined);
}

/** Celular deitado. Só o Android deixa, e só em tela cheia. */
export async function holdLandscape(): Promise<void> {
  await (screen.orientation as Orientation | undefined)?.lock?.('landscape').catch(() => undefined);
}
