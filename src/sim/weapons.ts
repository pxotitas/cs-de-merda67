/** Onde a arma fica: 0 principal, 1 pistola, 2 faca. */
export type Slot = 0 | 1 | 2;
export type WeaponKind = 'pistola' | 'submetralhadora' | 'fuzil' | 'escopeta' | 'sniper' | 'faca';
export type ShotSound = 'pistol' | 'silenced' | 'heavy' | 'smg' | 'rifle' | 'shotgun' | 'sniper' | 'knife';

export interface Weapon {
  id: string;
  name: string;
  about: string;
  kind: WeaponKind;
  slot: Slot;
  /** Dano no peito de perto, por projétil. Cabeça e perna multiplicam. */
  damage: number;
  /** Parte do dano que sobra a 40 m. */
  falloff: number;
  rpm: number;
  auto: boolean;
  mag: number;
  reserve: number;
  /** Segundos. */
  reload: number;
  draw: number;
  /** Abertura em radianos: parado, e quanto soma correndo a toda. */
  spread: number;
  moveSpread: number;
  pellets: number;
  /** Subida e balanço da mira por tiro, em radianos. */
  kick: number;
  sway: number;
  /** Velocidade de quem carrega, sendo 1 a da faca. */
  speed: number;
  /** Aproximações da mira, em vezes. Vazio: não tem luneta. */
  zoom: readonly number[];
  range: number;
  sound: ShotSound;
  pitch: number;
}

type Spec = Pick<Weapon, 'id' | 'name' | 'about' | 'kind' | 'damage' | 'rpm' | 'mag' | 'reload'> & Partial<Weapon>;

const KIND_DEFAULTS: Record<WeaponKind, Omit<Weapon, 'id' | 'name' | 'about' | 'kind' | 'damage' | 'rpm' | 'mag' | 'reload' | 'reserve'>> = {
  pistola: { slot: 1, falloff: 0.65, auto: false, draw: 0.45, spread: 0.006, moveSpread: 0.03, pellets: 1, kick: 0.016, sway: 0.004, speed: 0.98, zoom: [], range: 90, sound: 'pistol', pitch: 1 },
  submetralhadora: { slot: 0, falloff: 0.55, auto: true, draw: 0.55, spread: 0.01, moveSpread: 0.028, pellets: 1, kick: 0.0085, sway: 0.006, speed: 0.96, zoom: [], range: 80, sound: 'smg', pitch: 1 },
  fuzil: { slot: 0, falloff: 0.85, auto: true, draw: 0.75, spread: 0.0035, moveSpread: 0.06, pellets: 1, kick: 0.0135, sway: 0.0065, speed: 0.88, zoom: [], range: 160, sound: 'rifle', pitch: 1 },
  escopeta: { slot: 0, falloff: 0.15, auto: false, draw: 0.8, spread: 0.045, moveSpread: 0.015, pellets: 9, kick: 0.05, sway: 0.01, speed: 0.9, zoom: [], range: 45, sound: 'shotgun', pitch: 1 },
  sniper: { slot: 0, falloff: 0.97, auto: false, draw: 1, spread: 0.035, moveSpread: 0.12, pellets: 1, kick: 0.045, sway: 0.008, speed: 0.84, zoom: [2.6, 6], range: 220, sound: 'sniper', pitch: 1 },
  faca: { slot: 2, falloff: 1, auto: true, draw: 0.3, spread: 0, moveSpread: 0, pellets: 1, kick: 0, sway: 0, speed: 1, zoom: [], range: 1.9, sound: 'knife', pitch: 1 },
};

const weapon = (spec: Spec): Weapon => ({ ...KIND_DEFAULTS[spec.kind], reserve: spec.mag * 3, ...spec });

/** A posição na lista é o número que viaja pela rede. Arma nova entra no fim. */
export const WEAPONS: readonly Weapon[] = [
  weapon({ id: 'cuspideira', name: 'cuspideira', about: 'fraca, mas tem bala que não acaba', kind: 'pistola', damage: 25, rpm: 400, mag: 20, reload: 1.9, kick: 0.012 }),
  weapon({ id: 'fofoqueira', name: 'fofoqueira', about: 'fala baixinho: quase não faz barulho', kind: 'pistola', damage: 33, rpm: 340, mag: 12, reload: 2, spread: 0.004, sound: 'silenced' }),
  weapon({ id: 'marretinha', name: 'marretinha', about: 'duas no peito resolvem. o coice também', kind: 'pistola', damage: 54, falloff: 0.8, rpm: 210, mag: 7, reload: 2.1, spread: 0.005, moveSpread: 0.07, kick: 0.05, sway: 0.01, speed: 0.95, sound: 'heavy' }),
  weapon({ id: 'matraquinha', name: 'matraquinha', about: 'pistola automática. mira é opcional', kind: 'pistola', damage: 21, rpm: 720, auto: true, mag: 16, reload: 2, spread: 0.012, kick: 0.016, sway: 0.01, pitch: 1.15 }),
  weapon({ id: 'vespa', name: 'vespa', about: 'cospe rápido e só presta de perto', kind: 'submetralhadora', damage: 23, rpm: 850, mag: 30, reload: 2.2, spread: 0.018, moveSpread: 0.018, pitch: 1.2 }),
  weapon({ id: 'costureira', name: 'costureira', about: 'equilibrada, boa pra correr atirando', kind: 'submetralhadora', damage: 26, falloff: 0.65, rpm: 720, mag: 30, reload: 2.3, moveSpread: 0.02 }),
  weapon({ id: 'tijolao', name: 'tijolão', about: '50 balas num tijolo', kind: 'submetralhadora', damage: 22, rpm: 860, mag: 50, reload: 3, reserve: 100, speed: 0.93, pitch: 0.95 }),
  weapon({ id: 'cabuloso', name: 'cabuloso', about: 'uma na cabeça e tchau. segura o coice', kind: 'fuzil', damage: 36, rpm: 600, mag: 30, reload: 2.4, kick: 0.017, sway: 0.009, pitch: 0.9 }),
  weapon({ id: 'quatro-queijos', name: 'quatro queijos', about: 'preciso e fácil de controlar', kind: 'fuzil', damage: 31, rpm: 670, mag: 30, reload: 2.6, kick: 0.0115, sway: 0.005, speed: 0.9, pitch: 1.1 }),
  weapon({ id: 'pao-duro', name: 'pão duro', about: 'o fuzil de quem tá sem grana', kind: 'fuzil', damage: 28, rpm: 640, mag: 35, reload: 2.6, spread: 0.006, speed: 0.9 }),
  weapon({ id: 'zarolho', name: 'zarolho', about: 'tem lunetinha pra ver de longe', kind: 'fuzil', damage: 30, rpm: 600, mag: 30, reload: 2.9, zoom: [1.9], pitch: 1.05 }),
  weapon({ id: 'sai-da-frente', name: 'sai da frente', about: 'de perto apaga qualquer um', kind: 'escopeta', damage: 15, rpm: 68, mag: 8, reload: 3.2, reserve: 24 }),
  weapon({ id: 'serrada', name: 'serrada', about: 'dois tiros. reza pra acertar', kind: 'escopeta', damage: 14, rpm: 220, mag: 2, reload: 2.3, reserve: 24, pellets: 12, spread: 0.075, kick: 0.075, speed: 0.94, pitch: 0.85 }),
  weapon({ id: 'dedo-duro', name: 'dedo-duro', about: 'sniper leve pra quem não para quieto', kind: 'sniper', damage: 82, rpm: 52, mag: 10, reload: 2.5, speed: 0.95, moveSpread: 0.08, pitch: 1.25 }),
  weapon({ id: 'aposentadoria', name: 'aposentadoria', about: 'um tiro no peito e acabou o expediente', kind: 'sniper', damage: 115, rpm: 40, mag: 5, reload: 3.4, reserve: 20, pitch: 0.9 }),
  weapon({ id: 'canivete', name: 'canivete', about: 'golpe rápido, dano baixo', kind: 'faca', damage: 30, rpm: 190, mag: 0, reload: 0, pitch: 1.25 }),
  weapon({ id: 'peixeira', name: 'peixeira', about: 'a faca de sempre', kind: 'faca', damage: 40, rpm: 140, mag: 0, reload: 0 }),
  weapon({ id: 'cutelo', name: 'cutelo', about: 'lento e pesado', kind: 'faca', damage: 58, rpm: 95, mag: 0, reload: 0, speed: 0.98, pitch: 0.8 }),
];

/** Índice da arma em cada lugar: principal, pistola e faca. */
export type Loadout = readonly [primary: number, secondary: number, knife: number];

const indexOf = (id: string) => WEAPONS.findIndex((w) => w.id === id);
export const DEFAULT_LOADOUT: Loadout = [indexOf('cabuloso'), indexOf('cuspideira'), indexOf('peixeira')];

/** Troca o que não for arma daquele lugar pelo padrão. */
export function cleanLoadout(data: unknown): Loadout {
  const list: unknown[] = Array.isArray(data) ? data : [];
  return DEFAULT_LOADOUT.map((fallback, slot) => {
    const wanted = list[slot];
    return typeof wanted === 'number' && WEAPONS[wanted]?.slot === slot ? wanted : fallback;
  }) as unknown as Loadout;
}
