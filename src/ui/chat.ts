import type { Team } from '../map/types';
import { CHAT_LENGTH, type Member } from '../net/protocol';
import { find } from './dom';

const SHOWN_MS = 9000;
const KEPT = 8;

/** Conversa da partida. Abre com o mouse ainda preso, então dá pra escrever sem sair do jogo. */
export class Chat {
  onSend: (text: string, team: boolean) => void = () => {};
  /** O jogo para de ouvir as teclas enquanto a caixa está aberta. */
  onToggle: (open: boolean) => void = () => {};
  private readonly log = find<HTMLElement>('#chat ol');
  private readonly form = find<HTMLFormElement>('#chat form');
  private readonly label = find<HTMLElement>('#chat label');
  private readonly input = find<HTMLInputElement>('#chat input');
  private team = false;

  constructor() {
    this.input.maxLength = CHAT_LENGTH;
    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      const text = this.input.value.trim();
      this.close();
      if (text) this.onSend(text, this.team);
    });
    this.input.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' || e.code === 'Tab') {
        e.preventDefault();
        this.close();
      }
    });
    this.input.addEventListener('blur', () => this.close());
  }

  get isOpen(): boolean {
    return !this.form.hidden;
  }

  open(team: boolean): void {
    if (this.isOpen) return;
    this.team = team;
    this.label.textContent = team ? 'só pro time' : 'pra todos';
    this.input.value = '';
    this.form.hidden = false;
    this.log.classList.add('open');
    this.onToggle(true);
    this.input.focus();
  }

  close(): void {
    if (!this.isOpen) return;
    this.form.hidden = true;
    this.log.classList.remove('open');
    this.input.blur();
    this.onToggle(false);
  }

  add(from: Pick<Member, 'name' | 'team'> | undefined, text: string, team: boolean): void {
    const side: Team = from?.team ?? 'blue';
    const row = document.createElement('li');
    if (team) row.append(Object.assign(document.createElement('i'), { textContent: 'time' }));
    row.append(Object.assign(document.createElement('b'), { className: `${side}-name`, textContent: from?.name ?? 'alguém' }), ` ${text}`);
    this.log.append(row);
    if (this.log.childElementCount > KEPT) this.log.firstElementChild!.remove();
    setTimeout(() => row.classList.add('old'), SHOWN_MS);
  }

  clear(): void {
    this.close();
    this.log.replaceChildren();
  }
}
