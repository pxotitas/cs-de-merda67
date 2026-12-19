import { BOT_LEVELS, type BotLevel } from '../bots/skills';
import { canFullscreen } from '../browser/fullscreen';
import { FRAME_LIMITS } from '../loop';
import { GRAPHICS, type Graphics } from '../render/quality';
import { RESOLUTIONS } from '../render/resolution';
import type { GameAudio } from '../audio/audio';
import { find } from './dom';
import { bindMix } from './mixForm';
import { saveSettings, type NumberSetting, type Settings, type ToggleSetting } from './settings';

const TOGGLES: ToggleSetting[] = [
  'stretch',
  'pirate',
  'crisp',
  'shadows',
  'antialias',
  'radar',
  'speedometer',
  'fullscreen',
];

const RESOLUTION_LABELS: Record<string, string> = {
  auto: 'automática (baixa se travar)',
  janela: 'igual à janela',
  '1024x768': '1024 × 768 (4:3)',
  '800x600': '800 × 600 (4:3)',
  '640x480': '640 × 480 (4:3)',
};
const GRAPHICS_LABELS: Record<Graphics, string> = {
  baixo: 'baixo (PC da firma)',
  médio: 'médio',
  alto: 'alto',
  ultra: 'ultra (só com placa boa)',
};
/** O que cada nível muda nas outras opções. Depois dá pra ajustar uma por uma. */
const PRESETS: Record<Graphics, Pick<Settings, 'shadows' | 'viewDistance'>> = {
  baixo: { shadows: false, viewDistance: 60 },
  médio: { shadows: true, viewDistance: 170 },
  alto: { shadows: true, viewDistance: 170 },
  ultra: { shadows: true, viewDistance: 170 },
};
const BOT_LABELS: Record<BotLevel, string> = {
  parado: 'parados (só pra testar arma)',
  fácil: 'fáceis',
  normal: 'normais',
  difícil: 'difíceis (vão te humilhar)',
};
const FPS_LABELS: Record<string, string> = {
  vsync: 'vsync (igual ao monitor)',
  '120': 'sem vsync, até 120',
  '240': 'sem vsync, até 240',
  livre: 'sem vsync, sem limite',
};

export interface SettingsForm {
  onChange(listener: () => void): void;
  /** Troca todas as opções de uma vez, quando a conta traz as dela. */
  reload(settings: Settings): void;
}

/** Liga os campos da janela de opções às configurações salvas. */
export function bindSettings(settings: Settings, audio: GameAudio): SettingsForm {
  let listener = () => {};
  const fillers: (() => void)[] = [];
  const fill = () => fillers.forEach((write) => write());
  const commit = () => {
    saveSettings(settings);
    syncStretch();
    listener();
  };

  const bindNumber = (key: NumberSetting, format: (value: number) => string) => {
    const input = find<HTMLInputElement>(`#${key}`);
    const output = find<HTMLOutputElement>(`output[for=${key}]`);
    fillers.push(() => {
      input.value = String(settings[key]);
      output.value = format(settings[key]);
    });
    input.addEventListener('input', () => {
      settings[key] = input.valueAsNumber;
      output.value = format(settings[key]);
      commit();
    });
  };
  bindNumber('sensitivity', (value) => value.toFixed(2).replace('.', ','));
  bindNumber('viewDistance', (value) => (value >= 170 ? 'máxima' : `${value} m`));
  fillers.push(bindMix(settings, audio, () => commit()));
  bindNumber('volume', (value) => `${Math.round(value * 100)}%`);

  const bindChoice = <K extends 'resolution' | 'fps' | 'graphics' | 'bots'>(
    key: K,
    values: readonly Settings[K][],
    labels: Record<string, string>,
    onPick?: (value: Settings[K]) => void,
  ) => {
    const select = find<HTMLSelectElement>(`#${key}`);
    select.append(...values.map((value) => new Option(labels[value] ?? value.replace('x', ' × '), value)));
    fillers.push(() => (select.value = settings[key]));
    select.addEventListener('change', () => {
      settings[key] = select.value as Settings[K];
      onPick?.(settings[key]);
      fill();
      commit();
    });
  };
  bindChoice('resolution', RESOLUTIONS, RESOLUTION_LABELS);
  bindChoice('fps', FRAME_LIMITS, FPS_LABELS);
  bindChoice('bots', BOT_LEVELS, BOT_LABELS);
  bindChoice('graphics', GRAPHICS, GRAPHICS_LABELS, (level) => Object.assign(settings, PRESETS[level]));

  const toggle = (key: ToggleSetting) => find<HTMLInputElement>(`input[name=${key}]`);
  for (const key of TOGGLES) {
    fillers.push(() => (toggle(key).checked = settings[key]));
    toggle(key).addEventListener('change', () => {
      settings[key] = toggle(key).checked;
      commit();
    });
  }
  toggle('fullscreen').disabled = !canFullscreen;

  function syncStretch(): void {
    toggle('stretch').disabled = settings.resolution === 'auto' || settings.resolution === 'janela';
  }
  fill();
  syncStretch();
  return {
    reload(next) {
      Object.assign(settings, next);
      fill();
      syncStretch();
      listener();
    },
    onChange(next) {
      listener = next;
    },
  };
}
