import { loadOrder, saveOrder, swapPlaces, type HotbarOrder } from '../input/hotbar';
import { WEAPONS, type Loadout } from '../sim/weapons';
import { find } from './dom';

const KINDS = ['principal', 'secundária', 'corpo a corpo', 'granada', 'bugiganga'];

/** A barra de armas no arsenal: arrasta um lugar em cima do outro, ou clica nos dois, e eles trocam. */
export class HotbarForm {
  order: HotbarOrder = loadOrder();
  onChange: (order: HotbarOrder) => void = () => {};
  private readonly list = find<HTMLElement>('#hotbar-order');
  private readonly buttons: HTMLButtonElement[];
  private picked = -1;

  constructor(private readonly icons: readonly string[], private loadout: Loadout) {
    this.buttons = this.order.map((_, place) => this.button(place));
    this.list.replaceChildren(...this.buttons);
    this.draw();
  }

  show(loadout: Loadout): void {
    this.loadout = loadout;
    this.draw();
  }

  /** Relê o que está salvo, depois que a conta trouxe outra ordem. */
  refresh(): void {
    this.order = loadOrder();
    this.picked = -1;
    this.draw();
    this.onChange(this.order);
  }

  private button(place: number): HTMLButtonElement {
    const button = Object.assign(document.createElement('button'), { type: 'button', draggable: true });
    button.append(Object.assign(document.createElement('b'), { textContent: String(place + 1) }), Object.assign(new Image(), { alt: '', draggable: false }), document.createElement('span'));
    button.addEventListener('click', () => {
      if (this.picked < 0) this.pick(place);
      else this.swap(this.picked, place);
    });
    button.addEventListener('dragstart', (e) => {
      e.dataTransfer?.setData('text/plain', String(place));
      this.pick(place);
    });
    button.addEventListener('dragover', (e) => this.picked >= 0 && e.preventDefault());
    button.addEventListener('drop', (e) => {
      e.preventDefault();
      if (this.picked >= 0) this.swap(this.picked, place);
    });
    button.addEventListener('dragend', () => this.pick(-1));
    return button;
  }

  private pick(place: number): void {
    this.picked = place;
    this.draw();
  }

  private swap(a: number, b: number): void {
    this.picked = -1;
    if (a !== b) {
      this.order = swapPlaces(this.order, a, b);
      saveOrder(this.order);
      this.onChange(this.order);
    }
    this.draw();
  }

  private draw(): void {
    this.buttons.forEach((button, place) => {
      const slot = this.order[place];
      const weapon = this.loadout[slot];
      button.querySelector('img')!.src = this.icons[weapon];
      button.querySelector('span')!.textContent = KINDS[slot];
      button.ariaPressed = String(place === this.picked);
      button.ariaLabel = `lugar ${place + 1}: ${KINDS[slot]}, ${WEAPONS[weapon].name}. ${this.picked >= 0 && place !== this.picked ? 'clique pra trocar' : 'clique pra mover'}`;
    });
  }
}
