import { canFullscreen, canHoldEscape, isFullscreen, setFullscreen } from '../browser/fullscreen';
import type { Toast } from './toast';

const ASK_TIME = 6000;

/**
 * Em tela cheia, um Esc só pausa. O segundo, enquanto o aviso está na tela, sai dela.
 * O F11 alterna direto.
 */
export function bindEscape(toast: Toast, onAsk: () => void): void {
  const leave = () => void setFullscreen(false);
  let leaving = false;

  addEventListener('keydown', (e) => {
    if (e.code === 'F11' && canFullscreen && (canHoldEscape || isFullscreen())) {
      e.preventDefault();
      if (!e.repeat) void setFullscreen(!isFullscreen()).catch(() => undefined);
      return;
    }
    if (e.code !== 'Escape' || e.repeat || !isFullscreen()) return;
    e.preventDefault();
    if (document.pointerLockElement) {
      document.exitPointerLock();
    } else if (toast.visible) {
      leaving = true;
      toast.hide();
      leave();
      return;
    }
    toast.show('quer sair da tela cheia?', 'se quiser, é só apertar esc mais uma vez. se não, pode ignorar este aviso que ele some.', ASK_TIME, {
      label: 'sair da tela cheia',
      act: leave,
    });
    onAsk();
  });

  document.addEventListener('fullscreenchange', () => {
    if (isFullscreen() || leaving || canHoldEscape) {
      leaving = false;
      return;
    }
    toast.show('o navegador saiu da tela cheia', 'aqui ele não deixa o jogo segurar o esc. entrando com F11, o esc só pausa.', ASK_TIME);
  });
}
