import { SURFACES } from '../map/surface';
import type { SoundName } from './sounds';

/** Grupos de som com volume próprio, na ordem em que aparecem nas opções. */
export const SOUND_GROUPS = {
  tiros: { about: 'armas, explosões e recarga', sample: 'rifle' },
  passos: { about: 'os seus e os dos outros', sample: 'step_stone_1' },
  acertos: { about: 'quando você acerta ou leva', sample: 'headshot' },
  mortes: { about: 'os memes de sequência', sample: 'kill_1' },
  objetos: { about: 'coisa quebrando, comida e mola', sample: 'break_glass' },
  vinhetas: { about: 'sino do round, gongo e largada', sample: 'round_go' },
  motores: { about: 'carro, kart e pneu cantando', sample: 'motor_kart' },
  ambiente: { about: 'passarinho e grilo', sample: 'ambience' },
  música: { about: 'cada mapa tem a sua', sample: 'música' },
  menu: { about: 'botões e avisos', sample: 'ui_click' },
} as const satisfies Record<string, { about: string; sample: SoundName | 'música' }>;

export type SoundGroup = keyof typeof SOUND_GROUPS;
export type Mix = Record<SoundGroup, number>;
export const GROUP_NAMES = Object.keys(SOUND_GROUPS) as SoundGroup[];
export const LOUDEST = 1.5;

const OBJECTS = new Set<SoundName>(['eat', 'spring', 'horn', 'drain', 'warp', 'fizz', 'pickup', 'break_clay', 'break_glass', 'break_plastic', 'break_snow', 'break_wood', 'sky_beam', 'sky_rage', 'nextbot', 'nextbot_spawn', 'kart_boost', 'kart_spark', 'kart_roll', 'kart_item', 'kart_box', 'kart_throw', 'kart_bump', 'kart_hop', 'kart_zap']);
const STEPS = new Set<SoundName>([...SURFACES.flatMap((surface) => [`step_${surface}_1`, `step_${surface}_2`] as const), 'jump', 'land', 'body_fall']);
const HITS = new Set<SoundName>(['hit', 'hitmark', 'headshot', 'death', 'kart_spin']);
const JINGLES = new Set<SoundName>(['kart_beep', 'kart_go', 'kart_lap', 'kart_last_lap', 'kart_won', 'kart_done', 'bomb_beep', 'bomb_armed', 'good_news', 'bad_news']);

export function groupOf(name: SoundName): SoundGroup {
  if (name === 'ambience' || name === 'night') return 'ambiente';
  if (name === 'skid' || name.startsWith('motor_')) return 'motores';
  if (name === 'click' || name.startsWith('ui_')) return 'menu';
  if (name.startsWith('kill_')) return 'mortes';
  if (JINGLES.has(name) || name.startsWith('round_') || name.startsWith('match_')) return 'vinhetas';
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
