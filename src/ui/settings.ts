import { loadText, saveText } from '../browser/storage';
import { cleanMix, defaultMix, type Mix } from '../audio/mix';
import { isTouch } from '../browser/device';
import { BOT_LEVELS, type BotLevel } from '../bots/skills';
import { FRAME_LIMITS, type FrameLimit } from '../loop';
import { GRAPHICS, type Graphics } from '../render/quality';
import { RESOLUTIONS, type Resolution } from '../render/resolution';

export interface Settings {
  graphics: Graphics;
  /** Filtro de imagem de CD pirata. */
  pirate: boolean;
  sensitivity: number;
  volume: number;
  /** Volume de cada grupo de som, por cima do geral. */
  mix: Mix;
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
  /** Bots de quem joga sozinho. */
  bots: BotLevel;
}

type KeysOf<T> = { [K in keyof Settings]: Settings[K] extends T ? K : never }[keyof Settings];
export type NumberSetting = KeysOf<number>;
export type ToggleSetting = KeysOf<boolean>;

const KEY = 'settings';
const DEFAULTS: Settings = {
  graphics: isTouch ? 'baixo' : 'médio',
  pirate: false,
  sensitivity: 1,
  volume: 0.6,
  mix: defaultMix(),
  resolution: 'auto',
  viewDistance: 170,
  fps: 'vsync',
  stretch: true,
  crisp: false,
  shadows: !isTouch,
  antialias: false,
  radar: true,
  speedometer: true,
  fullscreen: false,
  bots: 'fácil',
};

export function loadSettings(): Settings {
  let saved: Partial<Settings> = {};
  try {
    saved = JSON.parse(loadText(KEY) ?? '{}') as Partial<Settings>;
  } catch {
    // Sem opções salvas ou arquivo estragado: usa o padrão.
  }
  const settings = { ...DEFAULTS, ...saved, mix: cleanMix(saved.mix) };
  if (!RESOLUTIONS.includes(settings.resolution)) settings.resolution = DEFAULTS.resolution;
  if (!GRAPHICS.includes(settings.graphics)) settings.graphics = DEFAULTS.graphics;
  if (!BOT_LEVELS.includes(settings.bots)) settings.bots = DEFAULTS.bots;
  if (!FRAME_LIMITS.includes(settings.fps)) settings.fps = DEFAULTS.fps;
  return settings;
}

export function saveSettings(settings: Settings): void {
  saveText(KEY, JSON.stringify(settings));
}
