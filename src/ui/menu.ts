import './config.css';
import { find } from './dom';

/** home: tela inicial. paused: por cima do jogo parado. closed: jogando. */
export type MenuState = 'home' | 'paused' | 'closed';
export type Page = 'play-page' | 'create' | 'join-page' | 'arsenal' | 'wardrobe' | 'account' | 'options' | 'aim' | 'keys' | 'credits';

export const CONFIG_PAGES: readonly Page[] = ['options', 'aim', 'keys', 'account', 'credits'];

export class Menu {
  private readonly root = find<HTMLElement>('#menu');
  private readonly play = find<HTMLButtonElement>('#play');
  private readonly status = find<HTMLElement>('#status');
  private readonly tabs = [...document.querySelectorAll<HTMLButtonElement>('[data-page]')];
  private state: MenuState = 'home';
  private busy = true;
  private inRoom = false;

  constructor(onPlay: () => void, onHome: () => void) {
    for (const tab of this.tabs) tab.addEventListener('click', () => this.openPage(tab.dataset.page as Page));
    this.openPage('play-page');
    this.play.addEventListener('click', onPlay);
    find('#resume').addEventListener('click', onPlay);
    find('#home').addEventListener('click', onHome);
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
    if (state !== this.state) this.openPage('play-page');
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

  get page(): Page {
    return this.root.dataset.page as Page;
  }

  openPage(page: Page): void {
    this.root.dataset.page = page;
    for (const inner of ['create', 'join-page'] as const) find<HTMLElement>(`#${inner}`).hidden = page !== inner;
    this.root.classList.toggle('configuring', CONFIG_PAGES.includes(page));
    this.root.scrollTop = 0;
    for (const tab of this.tabs) {
      const open = tab.dataset.page === page;
      if (open) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
      find<HTMLElement>(`#${tab.dataset.page}`).hidden = !open;
    }
  }

  private refresh(): void {
    this.play.disabled = this.busy;
    this.play.textContent = this.busy
      ? 'carregando'
      : this.state === 'paused'
        ? 'continuar'
        : this.inRoom
          ? 'entrar na partida'
          : 'jogar sozinho';
  }
}
