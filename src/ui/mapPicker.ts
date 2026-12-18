import type { GameMap } from '../map/types';
import { find } from './dom';

export interface MapPicker {
  show(map: GameMap): void;
  /** Numa sala, só o host escolhe. */
  setEnabled(enabled: boolean): void;
}

/** Faixa de mapas do início. Escolher um troca também a imagem de fundo. */
export function bindMapPicker(maps: readonly GameMap[], selected: GameMap, onPick: (map: GameMap) => void): MapPicker {
  const list = find<HTMLFieldSetElement>('#maps');
  const art = find<HTMLElement>('#art');
  const show = (map: GameMap) => {
    for (const image of art.querySelectorAll('img')) image.classList.toggle('on', image.dataset.map === map.id);
  };
  for (const map of maps) {
    const scene = Object.assign(document.createElement('img'), { alt: '', src: `/maps/${map.id}.webp` });
    scene.dataset.map = map.id;
    art.append(scene);

    const label = document.createElement('label');
    const input = Object.assign(document.createElement('input'), {
      type: 'radio',
      name: 'map',
      value: map.id,
      checked: map === selected,
    });
    const image = Object.assign(document.createElement('img'), { src: `/maps/${map.id}-mini.webp`, alt: '' });
    const name = Object.assign(document.createElement('strong'), { textContent: map.name });
    const about = Object.assign(document.createElement('span'), { textContent: map.about });
    label.append(input, image, name, about);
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
      list.querySelector<HTMLInputElement>(`input[value="${map.id}"]`)!.checked = true;
    },
    setEnabled(enabled) {
      list.disabled = !enabled;
    },
  };
}
