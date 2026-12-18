import { saveSettings, type Settings } from './settings';

function find<T extends Element>(selector: string): T {
  return document.querySelector<T>(selector)!;
}

export interface Menu {
  ready(): void;
  fail(message: string): void;
  setOpen(open: boolean): void;
  say(message: string): void;
}

export function createMenu(
  settings: Settings,
  onPlay: () => void,
  onChange: (settings: Settings) => void,
): Menu {
  const root = find<HTMLElement>('#menu');
  const play = find<HTMLButtonElement>('#play');
  const status = find<HTMLElement>('#status');

  const bind = (key: 'sensitivity' | 'volume' | 'resolution', format: (value: number) => string) => {
    const input = find<HTMLInputElement>(`#${key}`);
    const output = find<HTMLOutputElement>(`output[for=${key}]`);
    const show = () => (output.value = format(settings[key]));
    input.value = String(settings[key]);
    show();
    input.addEventListener('input', () => {
      settings[key] = input.valueAsNumber;
      show();
      saveSettings(settings);
      onChange(settings);
    });
  };
  const percent = (value: number) => `${Math.round(value * 100)}%`;
  bind('sensitivity', (value) => value.toFixed(2).replace('.', ','));
  bind('volume', percent);
  bind('resolution', percent);

  const shadows = find<HTMLInputElement>('#shadows');
  shadows.checked = settings.shadows;
  shadows.addEventListener('change', () => {
    settings.shadows = shadows.checked;
    saveSettings(settings);
    onChange(settings);
  });

  play.addEventListener('click', onPlay);

  return {
    ready() {
      play.disabled = false;
      play.textContent = 'jogar';
    },
    fail(message) {
      play.textContent = 'não carregou';
      status.textContent = message;
    },
    setOpen(open) {
      root.classList.toggle('closed', !open);
      root.inert = !open;
      document.body.classList.toggle('playing', !open);
      status.textContent = '';
      if (open && !play.disabled) play.textContent = 'continuar';
    },
    say(message) {
      status.textContent = message;
    },
  };
}
