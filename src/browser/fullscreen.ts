export const canFullscreen = document.fullscreenEnabled;

export function isFullscreen(): boolean {
  return document.fullscreenElement !== null;
}

/**
 * Nunca use navigator.keyboard.lock aqui: no Wayland ele desliga volume, brilho
 * e todos os atalhos do sistema enquanto o jogo está em tela cheia.
 */
export async function setFullscreen(on: boolean): Promise<void> {
  if (on === isFullscreen()) return;
  if (on) await document.documentElement.requestFullscreen({ navigationUI: 'hide' });
  else await document.exitFullscreen();
}
