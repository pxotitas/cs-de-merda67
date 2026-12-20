import type { GameMap } from '../map/types';
import { find } from './dom';

export interface MapPicker {
  show(map: GameMap): void;
  /** Numa sala, só o host escolhe. */
  setEnabled(enabled: boolean): void;
}

/** Faixa de mapas do início. Escolher um troca também a imagem de fundo. */
export function bindMapPicker(maps: readonly GameMap[], featured: ReadonlySet<string>, selected: GameMap, onPick: (map: GameMap) => void): MapPicker {
  const list = find<HTMLFieldSetElement>('#maps');
  const art = find<HTMLElement>('#art');
  const show = (map: GameMap) => {
    find('#map-name').textContent = map.name;
    find('#map-about').textContent = map.about;
    for (const image of art.querySelectorAll('img')) {
      const on = image.dataset.map === map.id;
      // A imagem grande só baixa quando o mapa é escolhido.
      if (on && !image.src) image.src = `/maps/${map.id}.webp`;
      image.classList.toggle('on', on);
    }
  };
  for (const map of maps) {
    if (map.track && !list.querySelector('h3')) list.append(Object.assign(document.createElement('h3'), { textContent: 'pistas de kart' }));
    const scene = Object.assign(document.createElement('img'), { alt: '' });
    scene.dataset.map = map.id;
    art.append(scene);

    const label = document.createElement('label');
    label.classList.toggle('featured', featured.has(map.id));
    const input = Object.assign(document.createElement('input'), {
      type: 'radio',
      name: 'map',
      value: map.id,
      checked: map === selected,
    });
    const image = Object.assign(document.createElement('img'), { src: `/maps/${map.id}-mini.webp`, alt: '', loading: 'lazy' as const });
    const name = Object.assign(document.createElement('strong'), { textContent: map.name });
    label.append(input, image, name);
    input.addEventListener('change', () => {
      show(map);
      onPick(map);
    });
    list.append(label);
  }
  show(selected);
  return {
    show(map) {
      show(map);
      const input = list.querySelector<HTMLInputElement>(`input[value="${map.id}"]`)!;
      input.checked = true;
      input.parentElement!.scrollIntoView({ block: 'nearest' });
    },
    setEnabled(enabled) {
      list.disabled = !enabled;
    },
  };
}
