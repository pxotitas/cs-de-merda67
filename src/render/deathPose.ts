import { WEAPONS } from '../sim/weapons';

export const DEATH_STYLES = ['cambalhota', 'tábua', 'joelhos', 'pirueta'] as const;
export type DeathStyle = (typeof DEATH_STYLES)[number];

/** Como alguém morreu: o jeito de cair e pra que lado do mapa o tiro empurrou. */
export interface Death {
  style: DeathStyle;
  way: number;
}

/** Um instante da queda. Ângulos em radianos, e os pares são esquerda e direita. */
export interface DeathPose {
  /** Quanto o corpo deitou na direção do tiro, e quanto girou em pé. */
  tilt: number;
  spin: number;
  /** O meio do corpo: altura, e quanto andou na direção do tiro. */
  core: number;
  slide: number;
  /** Quanto o quadril desceu, de joelho dobrado. */
  sink: number;
  bend: number;
  head: number;
  arms: readonly [left: Limb, right: Limb];
  thighs: readonly [number, number];
  shins: readonly [number, number];
}

type Limb = readonly [forward: number, out: number];

/** Altura do meio do corpo em pé, e deitado no chão. */
export const CORE = 0.8;
const LYING = 0.2;
const FLAT = Math.PI / 2;

const clamp = (n: number) => Math.max(0, Math.min(1, n));
/** Que parte do trecho entre a e b já passou. */
const span = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const soft = (n: number) => n * n * (3 - 2 * n);
const out = (n: number) => 1 - (1 - n) ** 3;
const mix = (a: number, b: number, n: number) => a + (b - a) * n;
/** Quique que vai morrendo depois de bater no chão no instante at. */
const bounce = (t: number, at: number, height: number, speed = 11) => (t < at ? 0 : Math.abs(Math.sin((t - at) * speed)) * height * Math.exp(-(t - at) * 5.5));
/** Espasmo: uma perna que ainda mexe um pouco, já no chão. */
const twitch = (t: number, at: number) => (t < at ? 0 : Math.sin((t - at) * 26) * 0.28 * Math.exp(-(t - at) * 5));

/** Explosão, escopeta e carro: voa girando e quica de costas. */
function flip(t: number): DeathPose {
  const land = 0.74;
  const air = span(t, 0, land);
  const down = span(t, land, land + 0.25);
  const flail = Math.sin(t * 24) * (1 - down);
  return {
    tilt: air * (Math.PI * 2 + FLAT) - bounce(t, land, 0.25),
    spin: 0,
    core: mix(CORE, LYING, air ** 2) + 4 * air * (1 - air) * 1.15 + bounce(t, land, 0.3, 9),
    slide: 1.5 * out(air) + 0.25 * out(down),
    sink: 0,
    bend: 0.5 * Math.sin(air * Math.PI),
    head: -0.4 * air + 0.3 * flail * 0.5,
    arms: [[2.4 * air + flail, -0.9 * air - 0.35], [2.4 * air - flail, 0.9 * air + 0.35]],
    thighs: [0.9 * Math.sin(air * Math.PI) + 0.4 * flail + 0.12, 0.9 * Math.sin(air * Math.PI) - 0.4 * flail - 0.1 + twitch(t, 1.35)],
    shins: [-1.3 * Math.sin(air * Math.PI) - 0.15, -1.3 * Math.sin(air * Math.PI) - 0.4 * down],
  };
}

/** Na cabeça: ela estala pra trás, o corpo endurece e cai feito tábua. */
function plank(t: number): DeathPose {
  const start = 0.14;
  const land = 0.68;
  const tilt = FLAT * span(t, start, land) ** 2.3 - bounce(t, land, 0.2);
  const hit = span(t, land, land + 0.08) * Math.exp(-Math.max(0, t - land) * 4);
  const snap = span(t, 0, 0.07) * (1 - 0.6 * span(t, 0.2, 0.6));
  return {
    tilt,
    spin: 0,
    core: CORE * Math.cos(tilt) + LYING * Math.sin(tilt),
    slide: CORE * Math.sin(tilt),
    sink: 0,
    bend: 0,
    head: 0.95 * snap - 0.5 * hit,
    arms: [[0.25 + 1.6 * hit, -0.25 - 1.1 * span(t, start, land)], [0.25 + 1.4 * hit, 0.25 + 1.1 * span(t, start, land)]],
    thighs: [0.05 + 0.9 * hit, 0.02 + 0.7 * hit + twitch(t, 1.3)],
    shins: [-0.1 - 0.5 * hit, -0.05 - 0.3 * hit],
  };
}

/** Os joelhos cedem, ele balança um instante e desaba de cara. */
function knees(t: number): DeathPose {
  const drop = soft(span(t, 0.05, 0.36));
  const land = 1.12;
  const fall = span(t, 0.66, land) ** 2;
  const sway = Math.sin(span(t, 0.36, 0.7) * Math.PI * 2) * 0.12;
  const tilt = FLAT * fall - bounce(t, land, 0.1) + sway * (1 - fall);
  const limp = soft(span(t, 0.1, 0.5));
  return {
    tilt,
    spin: 0.35 * fall,
    core: mix(CORE, LYING, fall) + bounce(t, land, 0.07),
    slide: 0.75 * fall,
    sink: 0.4 * drop * (1 - fall),
    bend: mix(0.45 * limp, 0.05, fall),
    head: -0.7 * limp * (1 - fall) + 0.3 * fall - bounce(t, land, 0.35),
    arms: [[0.1 + 0.25 * sway + 2.3 * fall, -0.15 - 0.5 * fall], [0.1 - 0.25 * sway + 0.9 * fall, 0.15 + 0.7 * fall]],
    thighs: [0.12 * drop, -0.12 * drop + twitch(t, 1.6)],
    shins: [mix(-1.62 * drop, -0.5, fall), mix(-1.62 * drop, -0.15, fall)],
  };
}

/** Gira feito pião com os braços abertos e cai torto. */
function twirl(t: number): DeathPose {
  const turn = out(span(t, 0, 0.95));
  const land = 0.98;
  const fall = span(t, 0.42, land) ** 1.9;
  const open = soft(span(t, 0, 0.2)) * (1 - 0.45 * fall);
  return {
    tilt: FLAT * fall - bounce(t, land, 0.16) + 0.16 * Math.sin(t * 13) * (1 - fall),
    spin: turn * Math.PI * 4.5,
    core: mix(CORE, LYING, fall) + bounce(t, land, 0.1),
    slide: 0.8 * fall,
    sink: 0.16 * soft(span(t, 0.2, 0.6)) * (1 - fall),
    bend: 0.2 * open,
    head: 0.45 * open - bounce(t, land, 0.3),
    arms: [[0.3 + 0.8 * fall, -1.45 * open - 0.2], [0.3 - 0.4 * fall, 1.45 * open + 0.2]],
    thighs: [0.45 * open, -0.35 * open + twitch(t, 1.45)],
    shins: [-0.5 * open - 0.2, -0.9 * open],
  };
}

const POSES: Record<DeathStyle, (t: number) => DeathPose> = { cambalhota: flip, tábua: plank, joelhos: knees, pirueta: twirl };

/** A pose deste jeito de morrer, seconds depois do tiro. Depois de uns dois segundos ela já não muda. */
export const deathPose = (style: DeathStyle, seconds: number): DeathPose => POSES[style](seconds);

/** Quando o corpo bate no chão, pra poeira e barulho. */
export const LANDS_AT: Record<DeathStyle, number> = { cambalhota: 0.74, tábua: 0.68, joelhos: 1.12, pirueta: 0.98 };

/** Pancada forte joga longe, tiro na cabeça derruba duro e o resto varia. chance vai de 0 a 1. */
export function styleFor(weapon: number, head: boolean, chance: number): DeathStyle {
  const { kind, projectile, id } = WEAPONS[weapon];
  if (id === 'atropelo' || kind === 'escopeta' || (projectile && projectile.push > 0)) return 'cambalhota';
  if (head || kind === 'sniper') return chance < 0.75 ? 'tábua' : 'cambalhota';
  return chance < 0.45 ? 'joelhos' : chance < 0.85 ? 'pirueta' : 'tábua';
}
