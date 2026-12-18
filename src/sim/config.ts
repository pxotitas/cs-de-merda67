export const TICK_RATE = 60;
export const TICK = 1 / TICK_RATE;

export const PLAYER = {
  halfWidth: 0.3,
  height: 1.8,
  crouchHeight: 1.3,
  eyeBelowTop: 0.18,
  stepHeight: 0.55,
};

export const MOVE = {
  runSpeed: 5.6,
  walkSpeed: 2.8,
  crouchSpeed: 2.2,
  groundAccel: 7,
  friction: 5.5,
  stopSpeed: 2.2,
  airAccel: 10,
  /** Encostado numa rampa de surf o controle é bem mais forte, senão ninguém sobe. */
  surfAccel: 60,
  /** Limite do empurrão no ar. É ele que permite ganhar velocidade virando o mouse (bhop e surf). */
  airWishSpeed: 0.75,
  gravity: 19,
  jumpSpeed: 6.8,
  maxSpeed: 22,
  maxFall: 38,
  /** Inclinação (altura / comprimento) a partir da qual a rampa vira surf. */
  surfSlope: 1.05,
};
