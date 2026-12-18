import { find } from './dom';

/** Aviso pequeno no canto direito. Some sozinho, e só existe um por vez. */
export class Toast {
  private readonly root = find<HTMLElement>('#toast');
  private readonly title = find<HTMLElement>('#toast strong');
  private readonly text = find<HTMLElement>('#toast p');
  private readonly action = find<HTMLButtonElement>('#toast button');
  private timer: ReturnType<typeof setTimeout> | undefined;
  private act = () => {};

  constructor() {
    this.action.addEventListener('click', () => {
      this.hide();
      this.act();
    });
  }

  get visible(): boolean {
    return !this.root.hidden;
  }

  show(title: string, text: string, duration: number, action?: { label: string; act: () => void }): void {
    this.title.textContent = title;
    this.text.textContent = text;
    this.action.hidden = !action;
    if (action) {
      this.action.textContent = action.label;
      this.act = action.act;
    }
    this.root.hidden = false;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.hide(), duration);
  }

  hide(): void {
    clearTimeout(this.timer);
    this.root.hidden = true;
  }
}
