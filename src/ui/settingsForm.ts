import { canCaptureKeys, canFullscreen } from '../browser/fullscreen';
import { FRAME_LIMITS } from '../loop';
import { RESOLUTIONS } from '../render/resolution';
import { find } from './dom';
import { saveSettings, type NumberSetting, type Settings, type ToggleSetting } from './settings';

const TOGGLES: ToggleSetting[] = [
  'stretch',
  'crisp',
  'shadows',
  'antialias',
  'radar',
  'speedometer',
  'fullscreen',
  'captureKeys',
];

const RESOLUTION_LABELS: Record<string, string> = {
  auto: 'automática (baixa se travar)',
  janela: 'igual à janela',
  '1024x768': '1024 × 768 (4:3)',
  '800x600': '800 × 600 (4:3)',
  '640x480': '640 × 480 (4:3)',
};
const FPS_LABELS: Record<string, string> = {
  vsync: 'vsync (igual ao monitor)',
  '120': 'sem vsync, até 120',
  '240': 'sem vsync, até 240',
  livre: 'sem vsync, sem limite',
};

export interface SettingsForm {
  onChange(listener: () => void): void;
}

/** Liga os campos da janela de opções às configurações salvas. */
export function bindSettings(settings: Settings): SettingsForm {
  let listener = () => {};
  const commit = () => {
    saveSettings(settings);
    syncStretch();
    listener();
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
  bindNumber('sensitivity', (value) => value.toFixed(2).replace('.', ','));
  bindNumber('volume', (value) => `${Math.round(value * 100)}%`);

  const bindChoice = <K extends 'resolution' | 'fps'>(
    key: K,
    values: readonly Settings[K][],
    labels: Record<string, string>,
  ) => {
    const select = find<HTMLSelectElement>(`#${key}`);
    select.append(...values.map((value) => new Option(labels[value] ?? value.replace('x', ' × '), value)));
    select.value = settings[key];
    select.addEventListener('change', () => {
      settings[key] = select.value as Settings[K];
      commit();
    });
  };
  bindChoice('resolution', RESOLUTIONS, RESOLUTION_LABELS);
  bindChoice('fps', FRAME_LIMITS, FPS_LABELS);

  const toggle = (key: ToggleSetting) => find<HTMLInputElement>(`input[name=${key}]`);
  for (const key of TOGGLES) {
    toggle(key).checked = settings[key];
    toggle(key).addEventListener('change', () => {
      settings[key] = toggle(key).checked;
      commit();
    });
  }
  toggle('fullscreen').disabled = !canFullscreen;
  toggle('captureKeys').disabled = !canCaptureKeys;

  function syncStretch(): void {
    toggle('stretch').disabled = settings.resolution === 'auto' || settings.resolution === 'janela';
  }
  syncStretch();
  return {
    onChange(next) {
      listener = next;
    },
  };
}
