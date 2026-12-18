import { find } from './dom';
import { saveSettings, type NumberSetting, type Settings, type ToggleSetting } from './settings';

const TOGGLES: ToggleSetting[] = ['shadows', 'retro', 'radar', 'speedometer', 'fullscreen'];

/** Liga os campos da janela de opções às configurações salvas. */
export function bindSettings(settings: Settings, onChange: () => void): void {
  const resolution = find<HTMLInputElement>('#resolution');
  const commit = () => {
    resolution.disabled = settings.retro;
    saveSettings(settings);
    onChange();
  };

  const bindNumber = (key: NumberSetting, format: (value: number) => string) => {
    const input = find<HTMLInputElement>(`#${key}`);
    const output = find<HTMLOutputElement>(`output[for=${key}]`);
    input.value = String(settings[key]);
    output.value = format(settings[key]);
    input.addEventListener('input', () => {
      settings[key] = input.valueAsNumber;
      output.value = format(settings[key]);
      commit();
    });
  };
  const percent = (value: number) => `${Math.round(value * 100)}%`;
  bindNumber('sensitivity', (value) => value.toFixed(2).replace('.', ','));
  bindNumber('volume', percent);
  bindNumber('resolution', percent);

  for (const key of TOGGLES) {
    const input = find<HTMLInputElement>(`input[name=${key}]`);
    input.checked = settings[key];
    input.addEventListener('change', () => {
      settings[key] = input.checked;
      commit();
    });
  }
  resolution.disabled = settings.retro;
}
