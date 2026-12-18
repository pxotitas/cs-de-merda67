import { ACTION_NAMES, ACTIONS, defaultBindings, keyName, loadBindings, rebind, saveBindings, type Action, type Bindings } from '../input/bindings';
import { find } from './dom';

/** Lista de teclas da página de controles. Clicar numa linha espera a próxima tecla. */
export class KeysForm {
  bindings: Bindings = loadBindings();
  onChange: (bindings: Bindings) => void = () => {};
  private readonly buttons = new Map<Action, HTMLButtonElement>();
  private readonly hint = find<HTMLElement>('#keys-hint');
  private waiting: Action | null = null;

  constructor() {
    find('#bindings').replaceChildren(...ACTION_NAMES.map((action) => this.row(action)));
    find('#reset-keys').addEventListener('click', () => this.apply(defaultBindings()));
    addEventListener('keydown', (e) => {
      if (!this.waiting) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      if (e.code === 'Escape') this.stop('');
      else this.take(e.code);
    }, true);
    addEventListener('mousedown', (e) => {
      if (!this.waiting) return;
      e.preventDefault();
      this.take(`mouse${e.button}`);
    }, true);
    addEventListener('wheel', () => this.waiting && this.take('wheel'), true);
    this.draw();
  }

  /** Relê o que está salvo, quando a conta trouxe outras teclas. */
  refresh(): void {
    this.bindings = loadBindings();
    this.onChange(this.bindings);
    this.draw();
  }

  private row(action: Action): HTMLLIElement {
    const button = Object.assign(document.createElement('button'), { type: 'button' });
    button.addEventListener('click', () => {
      // O clique que escolheu o mouse também chega aqui: sem isto a linha voltaria a esperar.
      if (performance.now() - this.takenAt < 250) return;
      this.waiting = action;
      this.say(`aperte a tecla pra "${ACTIONS[action][0]}". esc desiste.`);
      this.draw();
    });
    this.buttons.set(action, button);
    const row = document.createElement('li');
    row.append(Object.assign(document.createElement('span'), { textContent: ACTIONS[action][0] }), button);
    return row;
  }

  private takenAt = 0;

  private take(code: string): void {
    const next = rebind(this.bindings, this.waiting!, code);
    this.takenAt = performance.now();
    if (!next) {
      this.say('essa tecla é do navegador. tenta outra.');
      return;
    }
    this.apply(next);
  }

  private apply(bindings: Bindings): void {
    this.bindings = bindings;
    saveBindings(bindings);
    this.onChange(bindings);
    const empty = ACTION_NAMES.find((action) => bindings[action].length === 0);
    this.stop(empty ? `"${ACTIONS[empty][0]}" ficou sem tecla.` : 'salvo.');
  }

  private stop(message: string): void {
    this.waiting = null;
    this.say(message);
    this.draw();
  }

  private say(message: string): void {
    this.hint.textContent = message;
  }

  private draw(): void {
    for (const [action, button] of this.buttons) {
      const waiting = action === this.waiting;
      button.classList.toggle('waiting', waiting);
      const keys = this.bindings[action];
      button.replaceChildren(...(waiting ? ['aperte'] : keys.length > 0 ? keys.map(keyName) : ['nenhuma']).map((text) => Object.assign(document.createElement('kbd'), { textContent: text })));
      button.ariaLabel = `trocar a tecla de ${ACTIONS[action][0]}: ${keys.map(keyName).join(' ou ') || 'nenhuma'}`;
    }
  }
}
