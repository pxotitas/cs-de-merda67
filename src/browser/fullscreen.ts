interface KeyboardLock {
  lock(codes: string[]): Promise<void>;
  unlock(): void;
}

const keyboard = (navigator as Navigator & { keyboard?: KeyboardLock }).keyboard;

export const canFullscreen = document.fullscreenEnabled;

export function isFullscreen(): boolean {
  return document.fullscreenElement !== null;
}

/**
 * Entra ou sai da tela cheia. Em Chrome e Edge também segura Ctrl+W e afins,
 * então o Ctrl pode ser usado pra agachar sem fechar a aba.
 */
export async function setFullscreen(on: boolean): Promise<void> {
  if (on === isFullscreen()) return;
  if (!on) {
    keyboard?.unlock();
    await document.exitFullscreen();
    return;
  }
  await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  await keyboard?.lock(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ControlLeft', 'Space']).catch(() => undefined);
}

export function ctrlIsSafe(): boolean {
  return isFullscreen() && keyboard !== undefined;
}
