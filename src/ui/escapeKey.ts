import { loadText, saveText } from '../browser/storage';
import { canFullscreen, canHoldEscape, isFullscreen, setFullscreen } from '../browser/fullscreen';
import type { Toast } from './toast';

const ASK_TIME = 6000;
const QUIET_KEY = 'esc-toast-off';

/**
 * Em tela cheia, um Esc só pausa. O segundo, até 6 segundos depois, sai dela.
 * O F11 alterna direto.
 */
export function bindEscape(toast: Toast, onAsk: () => void): void {
  const leave = () => void setFullscreen(false);
  let leaving = false;
  let askedAt = -Infinity;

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
    } else if (performance.now() - askedAt < ASK_TIME) {
      leaving = true;
      askedAt = -Infinity;
      toast.hide();
      leave();
      return;
    }
    askedAt = performance.now();
    if (loadText(QUIET_KEY)) return;
    toast.show('jogo pausado', 'queria sair da tela cheia? então aperta esc de novo, por favor. se era só pra pausar, tá tudo certo.', ASK_TIME, {
      label: 'não mostrar de novo',
      act: () => saveText(QUIET_KEY, '1'),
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
