interface KeyboardLock {
  lock(codes: string[]): Promise<void>;
  unlock(): void;
}

const keyboard = (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard;
const CAPTURED = ['Escape', 'Tab', 'ControlLeft', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'Space'];

let capturing = false;

export const canFullscreen = document.fullscreenEnabled;
export const canCaptureKeys = keyboard !== undefined;

export function isFullscreen(): boolean {
  return document.fullscreenElement !== null;
}

export async function setFullscreen(on: boolean): Promise<void> {
  if (on === isFullscreen()) return;
  if (on) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  else await document.exitFullscreen();
}

/**
 * Segura Esc, Ctrl+W e afins dentro do jogo. É opcional porque em alguns sistemas
 * (Wayland, por exemplo) isso também desliga volume, brilho e atalhos do computador.
 */
export async function captureKeys(on: boolean): Promise<void> {
  capturing = on && isFullscreen() && keyboard !== undefined;
  if (capturing) await keyboard!.lock(CAPTURED).catch(() => (capturing = false));
  else keyboard?.unlock();
}

export function isCapturingKeys(): boolean {
  return capturing && isFullscreen();
}
