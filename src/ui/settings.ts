import { FRAME_LIMITS, type FrameLimit } from '../loop';
import { RESOLUTIONS, type Resolution } from '../render/resolution';

export interface Settings {
  sensitivity: number;
  volume: number;
  resolution: Resolution;
  /** Metros até a neblina fechar. */
  viewDistance: number;
  fps: FrameLimit;
  stretch: boolean;
  crisp: boolean;
  shadows: boolean;
  antialias: boolean;
  radar: boolean;
  speedometer: boolean;
  fullscreen: boolean;
}

type KeysOf<T> = { [K in keyof Settings]: Settings[K] extends T ? K : never }[keyof Settings];
export type NumberSetting = KeysOf<number>;
export type ToggleSetting = KeysOf<boolean>;

const KEY = 'cs-do-claude:settings';
const DEFAULTS: Settings = {
  sensitivity: 1,
  volume: 0.6,
  resolution: 'auto',
  viewDistance: 170,
  fps: 'vsync',
  stretch: true,
  crisp: false,
  shadows: true,
  antialias: false,
  radar: true,
  speedometer: true,
  fullscreen: false,
};

export function loadSettings(): Settings {
  let saved: Partial<Settings> = {};
  try {
    saved = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Settings>;
  } catch {
    // Sem opções salvas ou arquivo estragado: usa o padrão.
  }
  const settings = { ...DEFAULTS, ...saved };
  if (!RESOLUTIONS.includes(settings.resolution)) settings.resolution = DEFAULTS.resolution;
  if (!FRAME_LIMITS.includes(settings.fps)) settings.fps = DEFAULTS.fps;
  return settings;
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // Aba anônima pode bloquear; as opções só valem até fechar.
  }
}
