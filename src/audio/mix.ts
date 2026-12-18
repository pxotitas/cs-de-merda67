import type { SoundName } from './audio';

/** Grupos de som com volume próprio, na ordem em que aparecem nas opções. */
export const SOUND_GROUPS = {
  tiros: { about: 'armas, explosões e recarga', sample: 'rifle' },
  passos: { about: 'os seus e os dos outros', sample: 'step' },
  acertos: { about: 'quando você acerta ou leva', sample: 'headshot' },
  mortes: { about: 'os memes de sequência', sample: 'kill_1' },
  objetos: { about: 'coisa quebrando, comida e mola', sample: 'break_glass' },
  narrador: { about: 'vozes e vinhetas do round', sample: 'voice_fight' },
  ambiente: { about: 'passarinho e grilo', sample: 'ambience' },
  radinho: { about: 'a batida do boteco', sample: 'radio' },
  menu: { about: 'botões e avisos', sample: 'ui_click' },
} as const satisfies Record<string, { about: string; sample: SoundName }>;

export type SoundGroup = keyof typeof SOUND_GROUPS;
export type Mix = Record<SoundGroup, number>;
export const GROUP_NAMES = Object.keys(SOUND_GROUPS) as SoundGroup[];
export const LOUDEST = 1.5;

const OBJECTS = new Set<SoundName>(['eat', 'spring', 'pickup', 'break_clay', 'break_glass', 'break_plastic', 'break_snow', 'break_wood', 'sky_beam', 'sky_rage']);
const STEPS = new Set<SoundName>(['step', 'steps', 'jump', 'land']);
const HITS = new Set<SoundName>(['hit', 'hitmark', 'headshot', 'death']);

export function groupOf(name: SoundName): SoundGroup {
  if (name === 'ambience' || name === 'night') return 'ambiente';
  if (name === 'radio') return 'radinho';
  if (name === 'click' || name.startsWith('ui_')) return 'menu';
  if (name.startsWith('kill_')) return 'mortes';
  if (name.startsWith('voice_') || name.startsWith('round_') || name === 'match_over') return 'narrador';
  if (OBJECTS.has(name)) return 'objetos';
  if (STEPS.has(name)) return 'passos';
  return HITS.has(name) ? 'acertos' : 'tiros';
}

export const defaultMix = (): Mix => Object.fromEntries(GROUP_NAMES.map((group) => [group, 1])) as Mix;

export function cleanMix(data: unknown): Mix {
  const saved = (typeof data === 'object' && data !== null ? data : {}) as Record<string, unknown>;
  const mix = defaultMix();
  for (const group of GROUP_NAMES) {
    const value = saved[group];
    if (typeof value === 'number' && Number.isFinite(value)) mix[group] = Math.min(LOUDEST, Math.max(0, value));
  }
  return mix;
}
