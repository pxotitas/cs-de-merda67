import { loadText, saveText } from '../browser/storage';
import { cleanLoadout, MELEE, WEAPONS, type Loadout, type Weapon } from '../sim/weapons';
import { find } from './dom';

const KEY = 'loadout';
const GROUPS: readonly { title: string; kinds: readonly Weapon['kind'][] }[] = [
  { title: 'fuzis', kinds: ['fuzil'] },
  { title: 'submetralhadoras', kinds: ['submetralhadora'] },
  { title: 'escopetas', kinds: ['escopeta'] },
  { title: 'snipers', kinds: ['sniper'] },
  { title: 'lançadores', kinds: ['lançador'] },
  { title: 'arcos', kinds: ['arco'] },
  { title: 'pistolas', kinds: ['pistola'] },
  { title: 'corpo a corpo', kinds: ['faca'] },
  { title: 'granadas', kinds: ['granada'] },
  { title: 'bugigangas', kinds: ['bugiganga'] },
];

/** Notas de 0 a 1 só pra comparar as armas entre si. */
function ratings(w: Weapon): [label: string, value: number][] {
  const common: [string, number][] = [
    ['dano', Math.min(1, (w.damage * w.pellets) / 120)],
    ['cadência', Math.min(1, w.rpm / 860)],
  ];
  const weight: [string, number] = ['leveza', (w.speed - 0.7) / 0.4];
  if (w.slot === MELEE) return [...common, weight];
  if (w.slot > MELEE) return w.damage > 0 ? [['dano', Math.min(1, w.damage / 120)], ['alcance', w.projectile!.radius / 6]] : [];
  if (w.projectile) return [...common, weight];
  const accuracy = w.kind === 'sniper' ? 1 : 1 - Math.min(0.9, w.spread / 0.05);
  return [...common, ['precisão', accuracy], ['controle', 1 - Math.min(0.9, (w.kick + w.sway) / 0.07)], weight];
}

function savedLoadout(): Loadout {
  try {
    return cleanLoadout(JSON.parse(loadText(KEY) ?? 'null'));
  } catch {
    return cleanLoadout(null);
  }
}

/** Escolha das armas. Cada um dos cinco lugares aceita uma. */
export class Arsenal {
  loadout: Loadout;
  onChange: (loadout: Loadout) => void = () => {};
  private readonly list = find<HTMLElement>('#weapons');
  private readonly tabs = find<HTMLElement>('#weapon-kinds');
  private readonly card = find<HTMLElement>('#weapon-card');

  constructor(private readonly icons: readonly string[]) {
    this.loadout = savedLoadout();
    this.fill();
  }

  private fill(): void {
    const groups = GROUPS.map(({ title, kinds }) => this.group(title, kinds));
    this.list.replaceChildren(...groups);
    const tabs = GROUPS.map(({ title }, i) => {
      const tab = Object.assign(document.createElement('button'), { type: 'button', textContent: title });
      tab.addEventListener('click', () => open(i));
      return tab;
    });
    const open = (chosen: number) => {
      tabs.forEach((tab, i) => (tab.ariaPressed = String(i === chosen)));
      groups.forEach((group, i) => (group.hidden = i !== chosen));
    };
    this.tabs.replaceChildren(...tabs);
    open(GROUPS.findIndex(({ kinds }) => kinds.includes(WEAPONS[this.loadout[0]].kind)));
    this.describe(this.loadout[0]);
  }

  /** Relê o que está salvo, depois que a conta trouxe outra escolha. */
  refresh(): void {
    this.loadout = savedLoadout();
    this.fill();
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
    if (weapon.slot !== MELEE) {
      const row = document.createElement('div');
      row.append(
        Object.assign(document.createElement('dt'), { textContent: weapon.slot > MELEE ? 'usos' : 'balas' }),
        Object.assign(document.createElement('dd'), { textContent: weapon.slot > MELEE ? String(weapon.mag + weapon.reserve) : `${weapon.mag} + ${weapon.reserve}` }),
      );
      rows.push(row);
    }
    this.card.querySelector('dl')!.replaceChildren(...rows);
  }
}
