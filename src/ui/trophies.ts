import { ACHIEVEMENTS, type Achievement } from '../achievements/list';
import { amountOf, type Progress } from '../achievements/progress';
import { WEAPONS } from '../sim/weapons';

export interface TrophyIcons {
  weapons: readonly string[];
  characters: readonly string[];
}

const iconOf = ({ icon }: Achievement, icons: TrophyIcons | null): string | null =>
  !icons ? null : 'weapon' in icon ? (icons.weapons[WEAPONS.findIndex(({ id }) => id === icon.weapon)] ?? null) : (icons.characters[icon.character] ?? null);

const amount = (n: number) => Math.floor(n).toLocaleString('pt-BR');

/** A prateleira. progress só existe pra quem está aqui: dos amigos se vê o que saiu, e não quanto falta. */
export function trophyShelf(done: ReadonlySet<string>, icons: TrophyIcons | null, progress: Progress | null): HTMLElement[] {
  const sorted = [...ACHIEVEMENTS].sort((a, b) => Number(done.has(b.id)) - Number(done.has(a.id)));
  return sorted.map((one) => {
    const won = done.has(one.id);
    const item = Object.assign(document.createElement('li'), { className: won ? 'won' : '' });
    const medal = Object.assign(document.createElement('span'), { className: 'medal' });
    const picture = iconOf(one, icons);
    if (picture) medal.append(Object.assign(new Image(), { src: picture, alt: '' }));
    const text = document.createElement('div');
    text.append(Object.assign(document.createElement('b'), { textContent: one.name }), Object.assign(document.createElement('small'), { textContent: one.about }));
    if (!won && progress && one.goal > 1) {
      const now = Math.min(one.goal, amountOf(progress, one));
      const bar = Object.assign(document.createElement('progress'), { max: one.goal, value: now });
      bar.setAttribute('aria-label', `${amount(now)} de ${amount(one.goal)}`);
      text.append(bar, Object.assign(document.createElement('small'), { className: 'count', textContent: `${amount(now)} de ${amount(one.goal)}` }));
    }
    item.append(medal, text);
    return item;
  });
}

/** Foto, ou a primeira letra do nome quando não tem. */
export function portrait(name: string, photo: string | null): HTMLElement {
  const frame = Object.assign(document.createElement('span'), { className: 'portrait' });
  if (photo) frame.append(Object.assign(new Image(), { src: photo, alt: '' }));
  else frame.textContent = name.slice(0, 1).toLowerCase();
  return frame;
}
