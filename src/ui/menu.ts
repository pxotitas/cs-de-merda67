import { find } from './dom';

/** home: tela inicial. paused: por cima do jogo parado. closed: jogando. */
export type MenuState = 'home' | 'paused' | 'closed';

export class Menu {
  private readonly root = find<HTMLElement>('#menu');
  private readonly play = find<HTMLButtonElement>('#play');
  private readonly status = find<HTMLElement>('#status');
  private readonly openers = [...document.querySelectorAll<HTMLButtonElement>('[data-window]')];
  private state: MenuState = 'home';
  private busy = true;
  private inRoom = false;

  constructor(onPlay: () => void, onHome: () => void) {
    for (const opener of this.openers) {
      opener.addEventListener('click', () => {
        this.openWindow(opener.getAttribute('aria-expanded') === 'true' ? null : opener.dataset.window!);
      });
    }
    for (const close of document.querySelectorAll<HTMLButtonElement>('.window .close')) {
      close.addEventListener('click', () => {
        const id = close.closest('.window')!.id;
        this.openWindow(null);
        this.openers.find((opener) => opener.dataset.window === id)?.focus();
      });
    }
    this.play.addEventListener('click', onPlay);
    find('#home').addEventListener('click', onHome);
    // Com o jogo pausado, clicar fora dos botões também volta pra partida.
    this.root.addEventListener('click', (e) => {
      if (this.state === 'paused' && e.target === this.root) onPlay();
    });
  }

  setBusy(busy: boolean): void {
    this.busy = busy;
    this.refresh();
  }

  setRoom(inRoom: boolean): void {
    this.inRoom = inRoom;
    this.refresh();
  }

  setState(state: MenuState): void {
    if (state !== this.state) this.openWindow(null);
    this.state = state;
    this.root.dataset.state = state;
    this.root.inert = state === 'closed';
    document.body.classList.toggle('playing', state === 'closed');
    this.say('');
    this.refresh();
    if (state === 'paused') this.play.focus({ preventScroll: true });
  }

  say(message: string): void {
    this.status.textContent = message;
  }

  private refresh(): void {
    this.play.disabled = this.busy;
    this.play.textContent = this.busy ? 'carregando' : this.state === 'paused' ? 'continuar' : this.inRoom ? 'entrar na partida' : 'jogar sozinho';
  }

  openWindow(id: string | null): void {
    for (const opener of this.openers) {
      const open = opener.dataset.window === id;
      opener.setAttribute('aria-expanded', String(open));
      find<HTMLElement>(`#${opener.dataset.window}`).hidden = !open;
    }
    this.root.classList.toggle('has-window', id !== null);
    if (id) find(`#${id}`).scrollIntoView({ block: 'nearest' });
  }
}
