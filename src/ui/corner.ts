import { canFullscreen, isFullscreen, setFullscreen } from '../browser/fullscreen';
import { find } from './dom';
import { CONFIG_PAGES, type Menu } from './menu';

export function bindCorner(menu: Menu): void {
  const close = () => menu.openPage('play-page');
  find('#gear').addEventListener('click', () => (CONFIG_PAGES.includes(menu.page) ? close() : menu.openPage('options')));
  find('#config-close').addEventListener('click', close);
  const full = find<HTMLButtonElement>('#full');
  full.hidden = !canFullscreen;
  full.addEventListener('click', () => void setFullscreen(!isFullscreen()).catch(() => undefined));
}
