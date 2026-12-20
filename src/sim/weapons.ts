import { GOOFY_WEAPONS } from './goofyWeapons';
import { MORE_WEAPONS } from './moreWeapons';

/** Onde a arma fica: 0 principal, 1 secundária, 2 corpo a corpo, 3 granada, 4 bugiganga. */
export type Slot = 0 | 1 | 2 | 3 | 4;
export const MELEE: Slot = 2;
/** Daqui pra cima é coisa que acaba: some da mão quando usa a última. */
export const FIRST_CONSUMABLE: Slot = 3;
export type WeaponKind =
  | 'pistola'
  | 'submetralhadora'
  | 'fuzil'
  | 'escopeta'
  | 'sniper'
  | 'lançador'
  | 'arco'
  | 'faca'
  | 'granada'
  | 'bugiganga'
  | 'cenário';
export type ShotSound = 'pistol' | 'silenced' | 'heavy' | 'smg' | 'rifle' | 'carbine' | 'shotgun' | 'sniper' | 'knife' | 'rocket' | 'launcher' | 'bow' | 'throw' | 'plasma' | 'saw';
/** O que acontece quando o projétil chega. */
export type BlastEffect = 'blast' | 'flash' | 'smoke' | 'spring' | 'arrow' | 'plasma' | 'crumble' | 'splash' | 'gust' | 'pull' | 'warp';

/** Coisa que voa de verdade, em vez de acertar na hora. */
export interface Projectile {
  effect: BlastEffect;
  /** Metros por segundo, com a força toda. */
  speed: number;
  gravity: number;
  /** Quanto da velocidade sobra ao quicar. 0: explode no que encostar. */
  bounce: number;
  /** Segundos até explodir sozinho. */
  fuse: number;
  /** Metros que a explosão alcança. */
  radius: number;
  /** Empurrão no centro da explosão, em metros por segundo. Negativo puxa. */
  push: number;
}

export interface Weapon {
  id: string;
  name: string;
  about: string;
  kind: WeaponKind;
  slot: Slot;
  /** Dano no peito de perto, por projétil. Cabeça e perna multiplicam. Em explosão, o dano no centro. */
  damage: number;
  /** Quantas vezes o dano na cabeça vale o do peito. */
  head: number;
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
  /** Tiros seguidos até ela esquentar, e os segundos que ela fica sem atirar. 0: nunca esquenta. */
  burst: number;
  rest: number;
  /** Peso: velocidade de quem carrega, sendo 1 a da faca. */
  speed: number;
  /** Aproximações da mira, em vezes. Com uma só, segura pra mirar. Com duas, cada clique troca. */
  zoom: readonly number[];
  /** Tem luneta: a tela vira a lente. */
  scope: boolean;
  range: number;
  sound: ShotSound;
  pitch: number;
  /** Segundos segurando o botão até a força toda. 0: atira na hora. */
  charge: number;
  projectile: Projectile | null;
  /** Vida que devolve a quem usa, em vez de atirar. */
  heal: number;
  /** Segundos correndo mais, pra quem usa. */
  rush: number;
  /** Arranco pra onde a pessoa olha, em metros por segundo. */
  dash: number;
  /** Empurrão em quem leva o golpe. */
  knock: number;
}

export type WeaponSpec = Pick<Weapon, 'id' | 'name' | 'about' | 'kind' | 'damage' | 'rpm' | 'mag' | 'reload'> & Partial<Weapon>;
type Defaults = Omit<Weapon, 'id' | 'name' | 'about' | 'kind' | 'damage' | 'rpm' | 'mag' | 'reload' | 'reserve'>;

const BASE: Defaults = {
  slot: 0, head: 4, falloff: 1, auto: false, draw: 0.6, spread: 0, moveSpread: 0, pellets: 1, kick: 0, sway: 0, burst: 0, rest: 0, speed: 1, zoom: [], scope: false,
  range: 60, sound: 'pistol', pitch: 1, charge: 0, projectile: null, heal: 0, rush: 0, dash: 0, knock: 0,
};

const KIND_DEFAULTS: Record<WeaponKind, Defaults> = {
  pistola: { ...BASE, slot: 1, falloff: 0.65, draw: 0.45, spread: 0.006, moveSpread: 0.03, kick: 0.016, sway: 0.004, speed: 0.97, zoom: [1.2], range: 90 },
  submetralhadora: { ...BASE, falloff: 0.55, auto: true, draw: 0.55, spread: 0.01, moveSpread: 0.028, kick: 0.018, sway: 0.008, burst: 14, rest: 0.35, speed: 0.93, zoom: [1.25], range: 80, sound: 'smg' },
  fuzil: { ...BASE, head: 3, falloff: 0.85, auto: true, draw: 0.75, spread: 0.0035, moveSpread: 0.06, kick: 0.03, sway: 0.009, burst: 9, rest: 0.4, speed: 0.85, zoom: [1.4], range: 160, sound: 'rifle' },
  escopeta: { ...BASE, falloff: 0.15, draw: 0.8, spread: 0.045, moveSpread: 0.015, pellets: 9, kick: 0.05, sway: 0.01, speed: 0.87, zoom: [1.15], range: 45, sound: 'shotgun' },
  sniper: { ...BASE, falloff: 0.97, draw: 1, spread: 0.035, moveSpread: 0.12, kick: 0.045, sway: 0.008, speed: 0.79, zoom: [2.6, 6], scope: true, range: 220, sound: 'sniper' },
  lançador: { ...BASE, draw: 0.9, moveSpread: 0.01, kick: 0.04, sway: 0.006, speed: 0.75, zoom: [1.15], sound: 'launcher' },
  arco: { ...BASE, draw: 0.5, moveSpread: 0.01, kick: 0.01, speed: 0.95, zoom: [1.3], sound: 'bow' },
  faca: { ...BASE, slot: 2, auto: true, draw: 0.3, range: 1.9, sound: 'knife' },
  granada: { ...BASE, slot: 3, draw: 0.35, speed: 0.98, sound: 'throw' },
  bugiganga: { ...BASE, slot: 4, draw: 0.35, speed: 0.98, sound: 'throw' },
  cenário: { ...BASE },
};

const weapon = (spec: WeaponSpec): Weapon => ({ ...KIND_DEFAULTS[spec.kind], reserve: spec.mag * 3, ...spec });

/** A posição na lista é o número que viaja pela rede. Arma nova entra no fim. */
export const WEAPONS: readonly Weapon[] = [
  weapon({ id: 'cuspideira', name: 'cuspideira', about: 'fraca, mas tem bala que não acaba', kind: 'pistola', damage: 25, rpm: 400, mag: 20, reload: 1.9, kick: 0.012 }),
  weapon({ id: 'fofoqueira', name: 'fofoqueira', about: 'fala baixinho: quase não faz barulho', kind: 'pistola', damage: 33, rpm: 340, mag: 12, reload: 2, spread: 0.004, sound: 'silenced' }),
  weapon({ id: 'marretinha', name: 'marretinha', about: 'duas no peito resolvem. o coice também', kind: 'pistola', damage: 54, falloff: 0.8, rpm: 210, mag: 7, reload: 2.1, spread: 0.005, moveSpread: 0.07, kick: 0.05, sway: 0.01, speed: 0.94, sound: 'heavy' }),
  weapon({ id: 'matraquinha', name: 'matraquinha', about: 'pistola automática. mira é opcional', kind: 'pistola', damage: 18, rpm: 660, auto: true, mag: 16, reload: 2, spread: 0.012, kick: 0.022, sway: 0.012, burst: 10, rest: 0.35, pitch: 1.15 }),
  weapon({ id: 'vespa', name: 'vespa', about: 'cospe rápido e só presta de perto', kind: 'submetralhadora', damage: 19, rpm: 760, mag: 30, reload: 2.2, spread: 0.018, moveSpread: 0.018, pitch: 1.2 }),
  weapon({ id: 'costureira', name: 'costureira', about: 'equilibrada, boa pra correr atirando', kind: 'submetralhadora', damage: 22, falloff: 0.65, rpm: 640, mag: 30, reload: 2.3, moveSpread: 0.02 }),
  weapon({ id: 'tijolao', name: 'tijolão', about: '50 balas num tijolo', kind: 'submetralhadora', damage: 18, rpm: 720, mag: 50, reload: 3, reserve: 100, burst: 20, rest: 0.6, speed: 0.88, pitch: 0.95 }),
  weapon({ id: 'cabuloso', name: 'cabuloso', about: 'o fuzil que bate mais forte. segura o coice', kind: 'fuzil', damage: 27, rpm: 480, mag: 30, reload: 2.6, spread: 0.0045, kick: 0.042, sway: 0.014, burst: 8, rest: 0.45, pitch: 0.9 }),
  weapon({ id: 'quatro-queijos', name: 'quatro queijos', about: 'preciso e fácil de controlar', kind: 'fuzil', damage: 24, rpm: 540, mag: 30, reload: 2.6, kick: 0.025, sway: 0.007, speed: 0.87, sound: 'carbine' }),
  weapon({ id: 'pao-duro', name: 'pão duro', about: 'o fuzil de quem tá sem grana. espalha que é uma beleza', kind: 'fuzil', damage: 22, rpm: 540, mag: 35, reload: 2.6, spread: 0.006, speed: 0.88 }),
  weapon({ id: 'zarolho', name: 'zarolho', about: 'tem lunetinha pra ver de longe', kind: 'fuzil', damage: 24, rpm: 500, mag: 30, reload: 2.9, zoom: [1.9], scope: true, pitch: 0.92, sound: 'carbine' }),
  weapon({ id: 'sai-da-frente', name: 'sai da frente', about: 'de perto apaga qualquer um', kind: 'escopeta', damage: 15, rpm: 68, mag: 8, reload: 3.2, reserve: 24 }),
  weapon({ id: 'serrada', name: 'serrada', about: 'dois tiros. reza pra acertar', kind: 'escopeta', damage: 14, rpm: 220, mag: 2, reload: 2.3, reserve: 24, pellets: 12, spread: 0.075, kick: 0.075, speed: 0.92, pitch: 0.85 }),
  weapon({ id: 'dedo-duro', name: 'dedo-duro', about: 'sniper leve pra quem não para quieto', kind: 'sniper', damage: 82, rpm: 52, mag: 10, reload: 2.5, speed: 0.9, moveSpread: 0.08, pitch: 1.25 }),
  weapon({ id: 'aposentadoria', name: 'aposentadoria', about: 'um tiro no peito e acabou o expediente', kind: 'sniper', damage: 115, rpm: 40, mag: 5, reload: 3.4, reserve: 20, pitch: 0.9 }),
  weapon({ id: 'canivete', name: 'canivete', about: 'golpe rápido, dano baixo', kind: 'faca', damage: 30, rpm: 110, mag: 0, reload: 0, pitch: 1.25 }),
  weapon({ id: 'peixeira', name: 'peixeira', about: 'a faca de sempre', kind: 'faca', damage: 40, rpm: 85, mag: 0, reload: 0 }),
  weapon({ id: 'cutelo', name: 'cutelo', about: 'lento e pesado', kind: 'faca', damage: 58, rpm: 60, mag: 0, reload: 0, speed: 0.98, pitch: 0.8 }),
  weapon({ id: 'rojao', name: 'rojão', about: 'atire no chão e pule: ele te joga longe', kind: 'lançador', damage: 105, rpm: 70, mag: 4, reload: 3.2, reserve: 12, sound: 'rocket', projectile: { effect: 'blast', speed: 24, gravity: 0, bounce: 0, fuse: 5, radius: 3.8, push: 10.5 } }),
  weapon({ id: 'pasteleira', name: 'pasteleira', about: 'arremessa pastel quente que quica e explode', kind: 'lançador', damage: 88, rpm: 100, mag: 5, reload: 3.4, reserve: 15, speed: 0.8, projectile: { effect: 'blast', speed: 19, gravity: 15, bounce: 0.45, fuse: 1.6, radius: 3.4, push: 8 } }),
  weapon({ id: 'arco', name: 'arco torto', about: 'segure pra puxar. flecha cheia na cabeça é tchau', kind: 'arco', damage: 88, rpm: 120, mag: 1, reload: 0.35, reserve: 24, charge: 0.9, projectile: { effect: 'arrow', speed: 46, gravity: 10, bounce: 0, fuse: 6, radius: 0, push: 0 } }),
  weapon({ id: 'gemeas', name: 'gêmeas', about: 'duas adagas. ninguém corre mais que você', kind: 'faca', damage: 24, rpm: 160, mag: 0, reload: 0, speed: 1.08, range: 1.7, pitch: 1.4 }),
  weapon({ id: 'chinelo', name: 'chinelo', about: 'dói pouco, mas manda o cara pra lua', kind: 'faca', damage: 18, rpm: 70, mag: 0, reload: 0, knock: 9, range: 2.1, pitch: 0.7 }),
  weapon({ id: 'abacate', name: 'abacate', about: 'granada madura. quica e estoura em 2 segundos', kind: 'granada', damage: 115, rpm: 60, mag: 1, reload: 0.5, reserve: 1, projectile: { effect: 'blast', speed: 17, gravity: 15, bounce: 0.4, fuse: 2.2, radius: 5.5, push: 8 } }),
  weapon({ id: 'paparazzi', name: 'paparazzi', about: 'flash na cara. quem olha fica cego', kind: 'granada', damage: 0, rpm: 60, mag: 1, reload: 0.5, reserve: 1, projectile: { effect: 'flash', speed: 18, gravity: 15, bounce: 0.4, fuse: 1.5, radius: 26, push: 0 } }),
  weapon({ id: 'bombinha', name: 'bombinha junina', about: 'fraca, mas vem quatro', kind: 'granada', damage: 48, rpm: 110, mag: 1, reload: 0.3, reserve: 3, projectile: { effect: 'blast', speed: 20, gravity: 13, bounce: 0.3, fuse: 1, radius: 3, push: 5 } }),
  weapon({ id: 'marmita', name: 'marmita', about: 'come e recupera 60 de vida', kind: 'bugiganga', damage: 0, rpm: 40, mag: 1, reload: 0.8, reserve: 0, draw: 0.9, speed: 0.9, heal: 60 }),
  weapon({ id: 'gelo-seco', name: 'gelo seco', about: 'fumaça de balada pra se esconder', kind: 'bugiganga', damage: 0, rpm: 60, mag: 1, reload: 0.5, reserve: 1, projectile: { effect: 'smoke', speed: 16, gravity: 15, bounce: 0.35, fuse: 1.3, radius: 3.6, push: 0 } }),
  weapon({ id: 'mola', name: 'mola maluca', about: 'não machuca: joga todo mundo pra cima, você junto', kind: 'bugiganga', damage: 0, rpm: 60, mag: 1, reload: 0.5, reserve: 2, projectile: { effect: 'spring', speed: 20, gravity: 12, bounce: 0, fuse: 4, radius: 4, push: 13 } }),
  weapon({ id: 'barril', name: 'barril', about: 'explode se levar tiro', kind: 'cenário', damage: 95, rpm: 1, mag: 0, reload: 0, projectile: { effect: 'blast', speed: 0, gravity: 0, bounce: 0, fuse: 0, radius: 4.2, push: 10 } }),
  weapon({ id: 'ceu', name: 'ira do céu', about: 'não mexa com quem tá quieto lá em cima', kind: 'cenário', damage: 999, rpm: 1, mag: 0, reload: 0 }),
  weapon({ id: 'bombona', name: 'bombona', about: 'quem planta corre', kind: 'cenário', damage: 0, rpm: 1, mag: 0, reload: 0, projectile: { effect: 'blast', speed: 0, gravity: 0, bounce: 0, fuse: 0, radius: 12, push: 0 } }),
  weapon({ id: 'peixada', name: 'peixada', about: 'coitado', kind: 'cenário', damage: 0, rpm: 1, mag: 0, reload: 0, projectile: { effect: 'splash', speed: 0, gravity: 0, bounce: 0, fuse: 0, radius: 0, push: 0 } }),
  weapon({ id: 'cacos', name: 'cacos', about: 'era um caixote', kind: 'cenário', damage: 0, rpm: 1, mag: 0, reload: 0, projectile: { effect: 'crumble', speed: 0, gravity: 0, bounce: 0, fuse: 0, radius: 0, push: 0 } }),
  weapon({ id: 'atropelo', name: 'atropelo', about: 'não olhou pros dois lados', kind: 'cenário', damage: 0, rpm: 1, mag: 0, reload: 0 }),
  weapon({ id: 'nextbot', name: 'nextbot', about: 'era só um quadro na parede', kind: 'cenário', damage: 0, rpm: 1, mag: 0, reload: 0 }),
  ...[...MORE_WEAPONS, ...GOOFY_WEAPONS].map(weapon),
];

/** Índice da arma em cada lugar, na ordem de Slot. */
export type Loadout = readonly [primary: number, secondary: number, melee: number, grenade: number, gadget: number];
export const SLOTS = 5;

/** Faz efeito em quem usa, sem atirar nada. */
export const isSelfServed = ({ heal, rush, dash }: Pick<Weapon, 'heal' | 'rush' | 'dash'>) => heal > 0 || rush > 0 || dash > 0;

export const weaponIndex = (id: string) => WEAPONS.findIndex((w) => w.id === id);
export const DEFAULT_LOADOUT: Loadout = [weaponIndex('cabuloso'), weaponIndex('cuspideira'), weaponIndex('peixeira'), weaponIndex('abacate'), weaponIndex('marmita')];

/** Troca o que não for arma daquele lugar pelo padrão. */
export function cleanLoadout(data: unknown): Loadout {
  const list: unknown[] = Array.isArray(data) ? data : [];
  return DEFAULT_LOADOUT.map((fallback, slot) => {
    const wanted = list[slot];
    const found = typeof wanted === 'number' ? WEAPONS[wanted] : undefined;
    return found && found.slot === slot && found.kind !== 'cenário' ? wanted : fallback;
  }) as unknown as Loadout;
}
