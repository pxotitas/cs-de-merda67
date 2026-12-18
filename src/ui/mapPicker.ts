import type { GameMap } from '../map/types';
import { find } from './dom';

export function bindMapPicker(
  maps: readonly GameMap[],
  selected: GameMap,
  onPick: (map: GameMap) => void,
): void {
  const list = find<HTMLElement>('#map-list');
  for (const map of maps) {
    const label = document.createElement('label');
    const input = Object.assign(document.createElement('input'), {
      type: 'radio',
      name: 'map',
      value: map.id,
      checked: map === selected,
    });
    const image = Object.assign(document.createElement('img'), { src: `/maps/${map.id}.jpg`, alt: '' });
    const name = Object.assign(document.createElement('strong'), { textContent: map.name });
    const about = Object.assign(document.createElement('span'), { textContent: map.about });
    label.append(input, image, name, about);
    input.addEventListener('change', () => onPick(map));
    list.append(label);
  }
}
