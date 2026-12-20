import type { Friend, OpenRoom } from '../account/client';
import { findMap } from '../map';
import { cleanCode } from '../net/code';
import { MAX_PLAYERS } from '../net/protocol';
import { find } from './dom';

const CODE_LENGTH = 6;

/** Tela de entrar em sala: código, salas dos amigos e salas públicas. */
export class JoinPage {
  onJoin: (code: string) => void = () => {};
  onBack: () => void = () => {};
  onAccount: () => void = () => {};
  onRefresh: () => Promise<void> = async () => {};
  private readonly root = find<HTMLElement>('#join-page');
  private readonly code = find<HTMLInputElement>('#room-code');
  private readonly submit = find<HTMLButtonElement>('#join-room');
  private readonly status = find<HTMLElement>('#join-status');
  private readonly friends = find<HTMLElement>('#friend-rooms');
  private readonly publics = find<HTMLElement>('#public-rooms');
  private readonly reload = find<HTMLButtonElement>('#refresh-rooms');
  private readonly badge = find<HTMLElement>('#room-count');
  private account = false;
  private busy = false;

  constructor() {
    find('#code-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const code = cleanCode(this.code.value);
      if (code.length === CODE_LENGTH) this.onJoin(code);
      else {
        this.say('o código tem 6 letras e números. quem criou a sala vê ele na tela.');
        this.code.focus();
      }
    });
    // Aceita o convite inteiro colado: o código vem depois do jogo da velha.
    this.code.addEventListener('paste', (e) => {
      const text = e.clipboardData?.getData('text') ?? '';
      const link = /[#=/]([a-z0-9]{6})\/?$/i.exec(text.trim())?.[1];
      if (!link) return;
      e.preventDefault();
      this.code.value = link.toUpperCase();
      this.refresh();
    });
    this.code.addEventListener('input', () => this.refresh());
    find('#join-back').addEventListener('click', () => this.onBack());
    this.reload.addEventListener('click', async () => {
      this.reload.disabled = true;
      await this.onRefresh();
      this.reload.disabled = false;
    });
    this.setAccount(null);
  }

  focus(): void {
    this.code.focus({ preventScroll: true });
  }

  setCode(code: string): void {
    this.code.value = code;
    this.refresh();
  }

  say(text: string): void {
    this.status.textContent = text;
  }

  setBusy(busy: boolean): void {
    this.busy = busy;
    this.root.classList.toggle('busy', busy);
    for (const button of this.root.querySelectorAll<HTMLButtonElement>('.room-card button')) button.disabled = busy || button.dataset.full === 'true';
    this.refresh();
  }

  private refresh(): void {
    this.submit.disabled = this.busy;
    this.submit.classList.toggle('waiting', cleanCode(this.code.value).length < CODE_LENGTH);
  }

  setAccount(name: string | null): void {
    this.account = name !== null;
    this.reload.hidden = !this.account;
    this.badge.hidden = true;
    if (this.account) {
      for (const list of [this.friends, this.publics]) list.replaceChildren(this.note('procurando salas'));
      return;
    }
    this.friends.replaceChildren(this.note('entre na sua conta pra ver onde seus amigos estão.', ['entrar na conta', () => this.onAccount()]));
    this.publics.replaceChildren(this.note('a lista também precisa de conta. com o código dá pra entrar sem.'));
  }

  setRooms(rooms: readonly OpenRoom[], friends: readonly Friend[]): void {
    if (!this.account) return;
    const inside = (code: string) => friends.filter(({ state, room }) => state === 'friend' && room === code).map(({ name }) => name);
    const near = rooms.filter(({ code, visibility }) => visibility === 'friends' || inside(code).length > 0);
    const open = rooms.filter((room) => !near.includes(room)).sort((a, b) => b.players - a.players);
    const fill = (list: HTMLElement, some: readonly OpenRoom[], empty: string) =>
      list.replaceChildren(...(some.length > 0 ? some.map((room) => this.card(room, inside(room.code))) : [this.note(empty)]));
    fill(this.friends, near, friends.some(({ state }) => state === 'friend') ? 'nenhum amigo numa sala aberta agora.' : 'você ainda não tem amigos aqui. adicione pelo nome, na página da conta.');
    fill(this.publics, open, 'nenhuma sala pública agora. crie a primeira e deixe a porta aberta.');
    this.badge.hidden = rooms.length === 0;
    this.badge.textContent = rooms.length === 1 ? '1 sala aberta' : `${rooms.length} salas abertas`;
    this.setBusy(this.busy);
  }

  private note(text: string, action?: readonly [label: string, act: () => void]): HTMLLIElement {
    const row = Object.assign(document.createElement('li'), { className: 'empty' });
    row.append(Object.assign(document.createElement('p'), { textContent: text }));
    if (action) {
      const button = Object.assign(document.createElement('button'), { type: 'button', className: 'solid', textContent: action[0] });
      button.addEventListener('click', action[1]);
      row.append(button);
    }
    return row;
  }

  private card({ code, host, map, players }: OpenRoom, friends: readonly string[]): HTMLLIElement {
    const full = players >= MAX_PLAYERS;
    const { id, name } = findMap(map);
    const card = Object.assign(document.createElement('li'), { className: 'room-card' });
    const about = document.createElement('div');
    const seats = Object.assign(document.createElement('span'), { className: 'seats', ariaLabel: `${players} de ${MAX_PLAYERS} pessoas` });
    seats.append(...Array.from({ length: MAX_PLAYERS }, (_, i) => Object.assign(document.createElement('i'), { className: i < players ? 'on' : '' })));
    about.append(
      Object.assign(document.createElement('strong'), { textContent: `sala de ${host}` }),
      Object.assign(document.createElement('small'), { textContent: name }),
      seats,
    );
    const others = friends.filter((friend) => friend !== host);
    if (others.length > 0) about.append(Object.assign(document.createElement('small'), { className: 'with', textContent: `com ${others.join(', ')}` }));
    const enter = Object.assign(document.createElement('button'), { type: 'button', className: 'solid', textContent: full ? 'lotada' : 'entrar', ariaLabel: full ? `sala de ${host} lotada` : `entrar na sala de ${host}`, disabled: full });
    enter.dataset.full = String(full);
    enter.addEventListener('click', () => this.onJoin(code));
    card.append(Object.assign(new Image(), { src: `/maps/${id}-mini.webp`, alt: '', loading: 'lazy' as const }), about, enter);
    return card;
  }
}
