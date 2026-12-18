import { loadText, saveText } from '../browser/storage';
import { cleanLoadout, WEAPONS, type Loadout, type Weapon } from '../sim/weapons';
import { find } from './dom';

const KEY = 'loadout';
const GROUPS: readonly { title: string; kinds: readonly Weapon['kind'][] }[] = [
  { title: 'fuzis', kinds: ['fuzil'] },
  { title: 'submetralhadoras', kinds: ['submetralhadora'] },
  { title: 'escopetas e snipers', kinds: ['escopeta', 'sniper'] },
  { title: 'pistolas', kinds: ['pistola'] },
  { title: 'facas', kinds: ['faca'] },
];

/** Notas de 0 a 1 só pra comparar as armas entre si. */
function ratings(w: Weapon): [label: string, value: number][] {
  const common: [string, number][] = [
    ['dano', Math.min(1, (w.damage * w.pellets) / 120)],
    ['cadência', Math.min(1, w.rpm / 860)],
  ];
  if (w.slot === 2) return common;
  const accuracy = w.kind === 'sniper' ? 1 : 1 - Math.min(0.9, w.spread / 0.05);
  return [...common, ['precisão', accuracy], ['controle', 1 - Math.min(0.9, (w.kick + w.sway) / 0.07)], ['leveza', (w.speed - 0.75) / 0.25]];
}

function savedLoadout(): Loadout {
  try {
    return cleanLoadout(JSON.parse(loadText(KEY) ?? 'null'));
  } catch {
    return cleanLoadout(null);
  }
}

/** Escolha das armas. Cada lugar (principal, pistola, faca) aceita uma. */
export class Arsenal {
  loadout: Loadout;
  onChange: (loadout: Loadout) => void = () => {};
  private readonly list = find<HTMLElement>('#weapons');
  private readonly card = find<HTMLElement>('#weapon-card');

  constructor(private readonly icons: readonly string[]) {
    this.loadout = savedLoadout();
    this.list.replaceChildren(...GROUPS.map(({ title, kinds }) => this.group(title, kinds)));
    this.describe(this.loadout[0]);
  }

  /** Relê o que está salvo, depois que a conta trouxe outra escolha. */
  refresh(): void {
    this.loadout = savedLoadout();
    this.list.replaceChildren(...GROUPS.map(({ title, kinds }) => this.group(title, kinds)));
    this.describe(this.loadout[0]);
    this.onChange(this.loadout);
  }

  private group(title: string, kinds: readonly Weapon['kind'][]): HTMLFieldSetElement {
    const group = document.createElement('fieldset');
    group.append(Object.assign(document.createElement('legend'), { textContent: title }));
    WEAPONS.forEach((weapon, index) => {
      if (!kinds.includes(weapon.kind)) return;
      const option = document.createElement('label');
      const input = Object.assign(document.createElement('input'), {
        type: 'radio',
        name: `slot-${weapon.slot}`,
        checked: this.loadout[weapon.slot] === index,
      });
      input.addEventListener('change', () => this.choose(index));
      option.addEventListener('mouseenter', () => this.describe(index));
      input.addEventListener('focus', () => this.describe(index));
      option.append(
        input,
        Object.assign(new Image(), { src: this.icons[index], alt: '' }),
        Object.assign(document.createElement('span'), { textContent: weapon.name }),
      );
      group.append(option);
    });
    return group;
  }

  private choose(index: number): void {
    const { slot } = WEAPONS[index];
    this.loadout = this.loadout.map((old, i) => (i === slot ? index : old)) as unknown as Loadout;
    saveText(KEY, JSON.stringify(this.loadout));
    this.describe(index);
    this.onChange(this.loadout);
  }

  private describe(index: number): void {
    const weapon = WEAPONS[index];
    this.card.querySelector('img')!.src = this.icons[index];
    this.card.querySelector('h2')!.textContent = weapon.name;
    this.card.querySelector('p')!.textContent = weapon.about;
    const rows = ratings(weapon).map(([label, value]) => {
      const row = document.createElement('div');
      const meter = Object.assign(document.createElement('span'), { className: 'meter' });
      const bar = document.createElement('i');
      bar.style.transform = `scaleX(${Math.max(0.04, value)})`;
      meter.append(bar);
      const detail = document.createElement('dd');
      detail.append(meter);
      row.append(Object.assign(document.createElement('dt'), { textContent: label }), detail);
      return row;
    });
    if (weapon.slot !== 2) {
      const row = document.createElement('div');
      row.append(
        Object.assign(document.createElement('dt'), { textContent: 'balas' }),
        Object.assign(document.createElement('dd'), { textContent: `${weapon.mag} + ${weapon.reserve}` }),
      );
      rows.push(row);
    }
    this.card.querySelector('dl')!.replaceChildren(...rows);
  }
}
