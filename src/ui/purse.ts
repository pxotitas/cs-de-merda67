import type { ShopView } from '../session/casual';
import { find } from './dom';
import { price } from './shop';

const GAIN_MS = 2400;

/** Dinheiro e colete no canto da tela, e o "+300" de quando entra ou sai. */
export class PurseHud {
  private readonly root = find<HTMLElement>('#purse');
  private readonly money = find<HTMLElement>('#purse strong');
  private readonly gain = find<HTMLElement>('#purse em');
  private readonly vest = find<HTMLElement>('#armor');
  private readonly hint = find<HTMLElement>('#shop-hint');
  private had = -1;
  private timer: ReturnType<typeof setTimeout> | undefined;

  clear(): void {
    this.had = -1;
  }

  /** key: a tecla que abre a loja. */
  update(view: ShopView | null, alive: boolean, shopOpen: boolean, key: string): void {
    this.root.hidden = view === null;
    this.vest.hidden = view === null || view[0][1] === 0 || !alive;
    this.hint.hidden = view === null || view[0][4] === 0 || shopOpen;
    if (!view) return;
    const [money, vest, helmet, pliers, seconds] = view[0];
    const write = (element: HTMLElement, text: string) => {
      if (element.textContent !== text) element.textContent = text;
    };
    write(this.hint, `${key} abre a loja (${seconds})`);
    write(this.vest, `${vest} de colete${helmet ? ' e capacete' : ''}`);
    this.root.classList.toggle('pliers', pliers > 0);
    if (money === this.had) return;
    write(this.money, price(money));
    if (this.had >= 0) this.showGain(money - this.had);
    this.had = money;
  }

  private showGain(amount: number): void {
    clearTimeout(this.timer);
    this.gain.textContent = `${amount > 0 ? '+' : '-'} ${price(Math.abs(amount))}`;
    this.gain.classList.toggle('out', amount < 0);
    this.gain.hidden = false;
    this.timer = setTimeout(() => (this.gain.hidden = true), GAIN_MS);
  }
}
