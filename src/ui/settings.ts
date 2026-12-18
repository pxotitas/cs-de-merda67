export interface Settings {
  sensitivity: number;
  volume: number;
  resolution: number;
  shadows: boolean;
  retro: boolean;
  radar: boolean;
  speedometer: boolean;
  fullscreen: boolean;
}

export type NumberSetting = 'sensitivity' | 'volume' | 'resolution';
export type ToggleSetting = Exclude<keyof Settings, NumberSetting>;

const KEY = 'cs-de-merda67:settings';
const DEFAULTS: Settings = {
  sensitivity: 1,
  volume: 0.6,
  resolution: 1,
  shadows: true,
  retro: false,
  radar: true,
  speedometer: true,
  fullscreen: false,
};

export function loadSettings(): Settings {
  try {
    return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>) };
  } catch {
    return { ...DEFAULTS };
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Aba anônima pode bloquear; as opções só valem até fechar.
  }
}
