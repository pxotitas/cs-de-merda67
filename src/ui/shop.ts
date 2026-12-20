import { GEAR, GEAR_INFO, priceOf } from '../sim/prices';
import { FIRST_CONSUMABLE, WEAPONS, type Loadout, type Slot, type Weapon } from '../sim/weapons';
import type { Deal, ShopView } from '../session/casual';
import { isVacant, type CombatState } from '../sim/combat';
import { find } from './dom';

export const GROUPS: readonly { title: string; kinds: readonly Weapon['kind'][] }[] = [
  { title: 'proteção', kinds: [] },
  { title: 'pistolas', kinds: ['pistola'] },
  { title: 'submetralhadoras', kinds: ['submetralhadora'] },
  { title: 'escopetas', kinds: ['escopeta'] },
  { title: 'fuzis', kinds: ['fuzil'] },
  { title: 'snipers', kinds: ['sniper'] },
  { title: 'lançadores e arcos', kinds: ['lançador', 'arco'] },
  { title: 'granadas', kinds: ['granada'] },
  { title: 'bugigangas', kinds: ['bugiganga'] },
];
const GEAR_ART: Record<number, string> = {
  [GEAR.vest]: 'M5 3h4l3 3 3-3h4v7l-2 2v9H7v-9l-2-2z',
  [GEAR.helmet]: 'M4 14V9l4-5h8l4 5v5h-3v-2H7v2zM6 17h12v4H6z',
  [GEAR.pliers]: 'M9 2l2 6h2l2-6 3 4-3 6 1 10h-3l-1-8-1 8H8l1-10-3-6z',
};
export const price = (value: number) => `$ ${value.toLocaleString('pt-BR')}`;

/** Itens de cada aba, do mais barato pro mais caro. */
const ITEMS = GROUPS.map(({ kinds }) =>
  kinds.length === 0
    ? GEAR_INFO.map(({ item }) => item as number)
    : WEAPONS.flatMap(({ kind }, i) => (kinds.includes(kind) ? [i] : [])).sort((a, b) => costOf(a) - costOf(b)),
);

function costOf(item: number): number {
  return priceOf(item, { vest: 0, helmet: false }) ?? 0;
}

interface Card {
  item: number;
  root: HTMLElement;
  buy: HTMLButtonElement;
  cost: HTMLElement;
  note: HTMLElement;
  sell: HTMLButtonElement;
}

/** A loja do casual, por cima da partida. Dá pra comprar só com o teclado: número da aba, número do item. */
export class Shop {
  onTrade: (deal: Deal, item: number) => void = () => {};
  onClose: () => void = () => {};
  private readonly root = find<HTMLElement>('#shop');
  private readonly money = find<HTMLElement>('#shop-money');
  private readonly clock = find<HTMLElement>('#shop-clock');
  private readonly shelf = find<HTMLElement>('#shop-items');
  private readonly tabs: HTMLButtonElement[];
  private readonly mates = find<HTMLElement>('#shop-mates');
  private readonly kit = find<HTMLButtonElement>('#shop-kit');
  private cards: Card[] = [];
  private tab = 0;
  /** Falta o número do item, ou ainda o da aba. */
  private picked = false;
  private shown = '';

  constructor(private readonly icons: readonly string[], private readonly wanted: () => Loadout) {
    this.tabs = GROUPS.map(({ title }, i) => {
      const tab = Object.assign(document.createElement('button'), { type: 'button' });
      tab.append(Object.assign(document.createElement('kbd'), { textContent: String(i + 1) }), title);
      tab.addEventListener('click', () => this.show(i));
      return tab;
    });
    find('#shop-tabs').replaceChildren(...this.tabs);
    find('#shop-close').addEventListener('click', () => this.onClose());
    this.kit.addEventListener('click', () => this.buyKit());
    // Na captura, senão o número trocaria a arma da mão e o esc pausaria o jogo.
    addEventListener('keydown', (e) => this.key(e), true);
    this.show(0);
  }

  get open(): boolean {
    return !this.root.hidden;
  }

  toggle(open: boolean): void {
    this.root.hidden = !open;
    this.picked = false;
    if (open) this.tabs[this.tab].focus({ preventScroll: true });
  }

  private key(e: KeyboardEvent): void {
    if (!this.open) return;
    const digit = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1];
    if (!digit && e.code !== 'Escape' && e.code !== 'Backspace') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (e.repeat) return;
    if (e.code === 'Escape') this.onClose();
    else if (!digit) this.picked = false;
    else if (!this.picked) {
      if (GROUPS[Number(digit) - 1]) this.show(Number(digit) - 1);
      this.picked = true;
    } else this.cards[Number(digit) - 1]?.buy.click();
    this.root.classList.toggle('picked', this.picked);
  }

  private show(tab: number): void {
    this.tab = tab;
    this.tabs.forEach((button, i) => (button.ariaPressed = String(i === tab)));
    this.cards = ITEMS[tab].map((item, i) => this.card(item, i));
    this.shelf.replaceChildren(...this.cards.map(({ root }) => root));
    this.shown = '';
  }

  private card(item: number, i: number): Card {
    const gear = GEAR_INFO.find((one) => one.item === item);
    const { name, about } = gear ?? WEAPONS[item];
    const root = document.createElement('li');
    const buy = Object.assign(document.createElement('button'), { type: 'button', className: 'buy', title: about });
    const cost = document.createElement('b');
    const note = document.createElement('small');
    buy.append(gear ? this.drawing(item) : Object.assign(new Image(), { src: this.icons[item], alt: '' }), Object.assign(document.createElement('strong'), { textContent: name }), cost, note);
    if (i < 9) buy.prepend(Object.assign(document.createElement('kbd'), { textContent: String(i + 1) }));
    buy.addEventListener('click', () => this.onTrade('buy', item));
    const sell = Object.assign(document.createElement('button'), { type: 'button', className: 'sell', textContent: 'devolver', hidden: true });
    sell.addEventListener('click', () => this.onTrade('sell', item));
    root.append(buy, sell);
    return { item, root, buy, cost, note, sell };
  }

  private drawing(item: number): SVGElement {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', GEAR_ART[item]);
    svg.append(path);
    return svg;
  }

  /** O que a pessoa escolheu no arsenal, do mais importante pro menos. O host recusa o que não couber no bolso. */
  private buyKit(): void {
    const [primary, secondary, , grenade, gadget] = this.wanted();
    for (const item of [primary, GEAR.helmet, GEAR.vest, secondary, grenade, gadget]) this.onTrade('buy', item);
  }

  /** defends: só quem defende usa alicate. */
  update(view: ShopView, combat: CombatState, defends: boolean, nameOf: (id: number) => string): void {
    if (!this.open) return;
    const key = `${this.tab}:${JSON.stringify(view)}:${combat.loadout.join()}:${combat.ammo.join()}:${combat.reserve.join()}:${defends}`;
    if (key === this.shown) return;
    this.shown = key;
    const [[money, vest, helmet, pliers, seconds], wallets, bought] = view;
    const armor = { vest, helmet: helmet > 0 };
    const closed = seconds === 0;
    this.money.textContent = price(money);
    this.clock.textContent = closed ? 'a loja fechou' : `fecha em ${seconds}`;
    this.root.classList.toggle('closed', closed);
    this.kit.disabled = closed;
    for (const { item, root, buy, cost, note, sell } of this.cards) {
      const value = priceOf(item, armor)!;
      const slot = item < 0 ? -1 : WEAPONS[item].slot;
      const carrying = slot >= 0 && !isVacant(combat, slot) && combat.loadout[slot as Slot] === item;
      const count = carrying ? combat.ammo[slot] + combat.reserve[slot] : 0;
      const most = slot >= FIRST_CONSUMABLE ? WEAPONS[item].mag + WEAPONS[item].reserve : 1;
      const owned = item === GEAR.vest ? vest >= 100 : item === GEAR.helmet ? vest >= 100 && armor.helmet : item === GEAR.pliers ? pliers > 0 : slot >= FIRST_CONSUMABLE ? count >= most : carrying;
      const useless = item === GEAR.pliers && !defends;
      cost.textContent = price(value);
      note.textContent = useless ? 'só quem defende usa' : owned ? 'você tem' : slot >= FIRST_CONSUMABLE ? `${count} de ${most}` : value > money ? `faltam ${price(value - money)}` : '';
      root.classList.toggle('owned', owned);
      root.classList.toggle('dear', value > money && !owned);
      buy.disabled = closed || owned || useless || value > money;
      sell.hidden = closed || !bought.includes(item);
    }
    this.mates.replaceChildren(...wallets.map(([id, has]) => {
      const row = document.createElement('li');
      row.append(nameOf(id), Object.assign(document.createElement('b'), { textContent: price(has) }));
      return row;
    }));
  }
}
