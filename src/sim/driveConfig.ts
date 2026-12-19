import { TICK_RATE } from './config';

/** Metros e segundos. */
export interface Handling {
  top: number;
  reverse: number;
  accel: number;
  brake: number;
  /** Quanto perde por segundo sem acelerar. */
  coast: number;
  /** Giro em radianos por segundo, andando. */
  turn: number;
  /** Velocidade em que o volante já vira tudo. */
  fullTurnAt: number;
  /** Quão rápido para de escorregar de lado: andando normal, e no freio de mão ou derrapando. */
  grip: number;
  slide: number;
}

export const CAR_HANDLING: Handling = { top: 13, reverse: 5, accel: 7.5, brake: 20, coast: 2.5, turn: 2.1, fullTurnAt: 5, grip: 9, slide: 1.6 };
export const KART_HANDLING: Handling = { top: 34.5, reverse: 9, accel: 19, brake: 36, coast: 6, turn: 1.7, fullTurnAt: 9, grip: 7.5, slide: 2.1 };

/** Volante que chega aos poucos, em fração do caminho por segundo: virando, e voltando pro meio. */
export const WHEEL = { turn: 7, back: 10 };

/** Carro estragado. */
export const CAR_WEAR = {
  /** Quanto anda com cada número de pneus furados. Com dois ou mais, não sai do lugar. */
  power: [1, 0.45] as readonly number[],
  /** Cada pneu furado puxa o volante pro lado dele. */
  pull: 0.12,
  drag: 8,
};

export const DRIVE = {
  gravity: 19,
  /** Degrau que o carro sobe. Acima disso é parede. */
  step: 0.42,
  /** Raio dos dois círculos que batem nas coisas, e a distância deles até o meio. */
  radius: 0.92,
  axle: 1.05,
  kartRadius: 0.75,
  bounce: 0.25,
  kartSeat: 0.22,
  boardReach: 2.6,
  /** Até onde procurar parede, em volta do carro. */
  nearby: 4,
};

/** Só do kart. Tempos em ticks. */
export const KART_RULES = {
  boostSpeed: 1.38,
  boostAccel: 52,
  padBoost: Math.round(0.9 * TICK_RATE),
  padHalf: [3.2, 2] as const,
  jumpSpeed: 9,
  jumpHalf: 2.2,
  starSpeed: 1.18,
  /** Fora do asfalto. */
  roughTop: 0.45,
  roughBrake: 32,
  /** Só com a curva já solta um pouco a traseira, sem botão nenhum: é quanto sobra da aderência com tudo virado no talo. */
  looseGrip: 0.4,
  /** Correndo no talo o volante vira um pouco menos, senão qualquer toque joga no muro. */
  fastTurn: 0.82,
  driftFrom: 12,
  /** Na derrapagem a curva já vem, e o volante só abre ou fecha ela. */
  driftTurn: 0.95,
  driftSteer: 0.55,
  /** Segurou tanto, ganha tanto de turbo. */
  charges: [[130, 85], [55, 42]] as const,
  wallSlow: 0.4,
  /** Encostado no muro, o bico se ajeita com a pista nesta pressa, em vez de ficar grudado. */
  wallTurn: 3.2,
  /** Rodando, freia assim. */
  spinBrake: 30,
  /** O muro devolve pouco: a ideia é raspar e seguir. */
  bounce: 0.1,
  fallDepth: 9,
  fallPenalty: Math.round(0.8 * TICK_RATE),
};
