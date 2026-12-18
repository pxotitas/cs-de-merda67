export const TICK_RATE = 60;
export const TICK = 1 / TICK_RATE;

export const PLAYER = {
  halfWidth: 0.3,
  height: 1.8,
  crouchHeight: 1.3,
  eyeBelowTop: 0.18,
  stepHeight: 0.55,
  /** Degrau que dá pra vencer no ar, pra não enroscar em meio-fio pulando. */
  airStepHeight: 0.3,
  /** Quina de até este tamanho empurra o jogador pro lado em vez de parar. */
  cornerSlip: 0.42,
};

/** Correr vale 250 unidades, como no CS 1.6. As proporções abaixo são as de lá. */
export const RUN_SPEED = 4.5;
export const UNITS_PER_METER = 250 / RUN_SPEED;
const units = (value: number) => value / UNITS_PER_METER;

export const MOVE = {
  runSpeed: RUN_SPEED,
  walkSpeed: units(130),
  crouchSpeed: units(90),
  groundAccel: 5,
  friction: 4,
  stopSpeed: units(75),
  airAccel: 10,
  /** Limite do empurrão no ar. É dele que vêm o bhop e o surf: só virando a mira dá pra acelerar. */
  airWishSpeed: units(30),
  /** Pular acima disto corta a velocidade, igual ao 1.6. */
  jumpSpeedCap: units(300),
  /** Encostado numa rampa de surf o controle é bem mais forte, senão ninguém sobe. */
  surfAccel: 60,
  gravity: 17,
  jumpSpeed: 6.3,
  maxSpeed: units(900),
  maxFall: 38,
  /** Inclinação (altura / comprimento) a partir da qual a rampa vira surf. */
  surfSlope: 1.05,
};
