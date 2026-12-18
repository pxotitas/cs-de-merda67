import { find } from './dom';

export interface Menu {
  ready(): void;
  setOpen(open: boolean): void;
  /** Depois de trocar de mapa o botão volta a ser "jogar". */
  setFresh(): void;
  say(message: string): void;
}

/** Menu principal e janelas: uma aberta por vez. */
export function createMenu(onPlay: () => void): Menu {
  const root = find<HTMLElement>('#menu');
  const play = find<HTMLButtonElement>('#play');
  const status = find<HTMLElement>('#status');
  const openers = [...document.querySelectorAll<HTMLButtonElement>('[data-window]')];

  const show = (id: string | null) => {
    for (const opener of openers) {
      const open = opener.dataset.window === id;
      opener.setAttribute('aria-expanded', String(open));
      find<HTMLElement>(`#${opener.dataset.window}`).hidden = !open;
    }
  };
  for (const opener of openers) {
    opener.addEventListener('click', () => {
      show(opener.getAttribute('aria-expanded') === 'true' ? null : opener.dataset.window!);
    });
  }
  for (const close of document.querySelectorAll<HTMLButtonElement>('.window .close')) {
    close.addEventListener('click', () => {
      const id = close.closest('.window')!.id;
      show(null);
      openers.find((opener) => opener.dataset.window === id)?.focus();
    });
  }
  play.addEventListener('click', onPlay);

  return {
    ready() {
      play.disabled = false;
      play.textContent = 'jogar';
    },
    setOpen(open) {
      root.classList.toggle('closed', !open);
      root.inert = !open;
      document.body.classList.toggle('playing', !open);
      status.textContent = '';
      if (open) play.textContent = 'continuar';
    },
    setFresh() {
      play.textContent = 'jogar';
    },
    say(message) {
      status.textContent = message;
    },
  };
}
