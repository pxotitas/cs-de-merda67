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
  /** Limite do empurrão no ar. É ele que permite ganhar velocidade virando o mouse (bhop e surf). */
  airWishSpeed: units(30),
  /** No ar, recupera até a velocidade de corrida e faz a curva junto com a mira. */
  airControl: 5,
  /** Pulo emendado em até este número de ticks no chão conta como bhop. */
  hopWindow: 6,
  hopGain: units(15),
  hopMaxSpeed: units(360),
  /** Encostado numa rampa de surf o controle é mais forte, senão ninguém sobe. Alto demais vira tranco. */
  surfAccel: 24,
  gravity: 17,
  jumpSpeed: 6.3,
  maxSpeed: units(900),
  maxFall: 38,
  /** Inclinação (altura / comprimento) a partir da qual a rampa vira surf. */
  surfSlope: 1.05,
};

/** Corrida: tempos em segundos pra gastar ou encher a barra inteira. */
export const SPRINT = {
  speed: units(330),
  drainTime: 6,
  refillTime: 5,
  refillTimeMoving: 9,
  /** Quem zera a barra só volta a correr depois de recuperar isto. */
  recovered: 0.3,
};

export const COMBAT = {
  health: 100,
  respawnTime: 3,
  /** Segundos sem levar dano depois de nascer. Atirar cancela. */
  spawnShield: 2,
  /** Trocar de arma depois disto só vale no próximo respawn. */
  armoryTime: 15,
  /** Quanto o host volta no tempo pra conferir um tiro, no máximo. */
  maxRewind: 0.35,
  zoomSpeed: 0.6,
  zoomSpread: 0.06,
  crouchSpread: 0.75,
  airSpread: 1.6,
  heavyKnife: 2,
  heavyKnifeWait: 2.2,
  /** Por tick. */
  kickDecay: 0.86,
  kickDecayFiring: 0.955,
  sprayRecovery: 0.35,
};

/** Comida espalhada pelo mapa. */
export const SNACK = {
  heal: { coxinha: 50, guarana: 25 },
  reach: 0.95,
  backTicks: 25 * TICK_RATE,
};
