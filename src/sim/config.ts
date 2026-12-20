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
  /** Mirando pela luneta, e mirando pela arma mesmo. */
  scopeSpeed: 0.6,
  scopeSpread: 0.06,
  aimSpeed: 0.78,
  aimSpread: 0.35,
  crouchSpread: 0.75,
  /** Quanto andar e pular abrem a mira. 1 é o valor cheio de cada arma. */
  moveSpread: 0.45,
  airSpread: 0.5,
  /** Menos que isto de puxada o arco não solta. */
  minCharge: 0.15,
  heavyKnife: 2,
  heavyKnifeWait: 2.2,
  /** Por tick. */
  kickDecay: 0.86,
  kickDecayFiring: 0.955,
  sprayRecovery: 0.35,
  /** Quanto o energético acelera o passo. */
  rushSpeed: 1.5,
  /** Do arranco do refri, a parte que sobe, e o pulinho que tira do chão. */
  dashLift: 0.6,
  dashHop: 3.2,
};

/** Comida espalhada pelo mapa. */
export const SNACK = {
  meal: 50,
  bite: 25,
  reach: 0.95,
  backTicks: 25 * TICK_RATE,
};

export const BLAST = {
  /** Parte do dano que sobra na beirada. */
  edge: 0.25,
  /** Dano em si mesmo, pra dar pra voar com o rojão sem morrer na primeira. */
  self: 0.35,
  /** Sempre joga um pouco pra cima. */
  lift: 0.35,
  headArrow: 2.2,
};

/** Vingança do sol e da lua, em ticks. */
export const WRATH = {
  /** Do tiro até o raio cair. */
  charge: Math.round(1.7 * TICK_RATE),
  /** Quanto o jogo continua vermelho depois. */
  fade: Math.round(2.5 * TICK_RATE),
  /** Quanto do tamanho da figura conta como acerto. */
  forgiving: 0.9,
};

/** Modo casual. Distâncias em metros, tempos em ticks. */
export const BOMB = {
  siteRadius: 2.6,
  pickReach: 1.2,
  defuseReach: 1.7,
  plantTicks: 3 * TICK_RATE,
  defuseTicks: 10 * TICK_RATE,
  /** Com o alicate. */
  quickDefuseTicks: 5 * TICK_RATE,
  /** Quem largou a bombona fica este tempo sem pegar de volta. */
  shyTicks: 1.5 * TICK_RATE,
  fuseTicks: 40 * TICK_RATE,
  /** Andando mais rápido que isto o trabalho para. */
  stillSpeed: 0.8,
  dropReach: 30,
  /** A explosão atravessa parede: até killRadius mata, e some em radius. */
  killRadius: 7,
  radius: 16,
  damage: 260,
};

/** Loja do casual. Tempos em ticks, distância em metros. */
export const SHOP = {
  /** Parado na base, só comprando. */
  freezeTicks: 10 * TICK_RATE,
  /** Depois que o round começa, ainda dá pra comprar por este tempo, perto da base. */
  openTicks: 20 * TICK_RATE,
  reach: 14,
  /** Arma largada cai um pouco à frente. */
  toss: 1.7,
};

/** Rouba-bandeira. */
export const FLAGS = {
  reach: 1.3,
  /** Quem fizer isto primeiro leva o round na hora. */
  goal: 3,
  backTicks: 25 * TICK_RATE,
  dropReach: 30,
};

/** Peixes de tênis. Velocidades em metros por segundo. */
export const PETS = {
  count: 6,
  height: 0.75,
  walkSpeed: 0.9,
  fleeSpeed: 3.6,
  chaseSpeed: 5.2,
  fallSpeed: 7,
  /** Desnível que ele desce sozinho, e atrás de um amigo. */
  drop: 0.7,
  brave: 4,
  restChance: 0.45,
  moodTicks: 2 * TICK_RATE,
  fleeTicks: 2.5 * TICK_RATE,
  hearing: 9,
  callReach: 2.4,
  /** Distância que ele mantém de quem segue, e a que faz ele desistir. */
  heel: 1.3,
  leash: 25,
  backTicks: 20 * TICK_RATE,
  spread: 12,
  tries: 60,
};

/** Vida do que quebra sem explodir. */
export const FRAGILE = { caixote: 50, vidro: 1, vaso: 12, cadeira: 26, mesinha: 45, mesa: 80, banco: 80, neve: 70, abobora: 25, presente: 20, privada: 54 };

/** Barris: levam tiro, explodem e às vezes soltam alguma coisa. */
export const BARREL = {
  health: 26,
  /** Ticks até o barril do lado explodir junto. */
  chain: 7,
  backTicks: 40 * TICK_RATE,
  dropChance: 0.6,
  /** Caixote também esconde coisa, só que menos. */
  crateDropChance: 0.3,
  dropTicks: 25 * TICK_RATE,
  dropHeal: 35,
};
