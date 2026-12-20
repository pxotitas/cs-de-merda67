import { RUN_SPEED } from '../sim/config';
import { bendLeg } from './limbs';

/** Coxa e canela, do encaixe até o próximo. */
export const THIGH = 0.32;
export const SHIN = 0.347;

/** Passada: metade do comprimento, parado e correndo, a altura que o pé sobe, e quanto o quadril baixa pra perna alcançar. */
const STEP = { short: 0.2, long: 0.31, lift: 0.2, flick: 0.1, drop: 0.05 };
/** Com a arma na mão, um pé fica na frente do outro. */
const STANCE = { ahead: 0.1, behind: -0.09, apart: 0.07, toes: 0.18 };
const BREATH = { pace: 1.7, depth: 0.007 };
/** No ar: subindo recolhe as pernas, caindo estica pra alcançar o chão. */
const AIR = { front: 0.24, back: -0.24, tuck: 0.2, backTuck: 0.17, reach: 0.06, vertical: 4.5 };
/** Queda: quanto o quadril desce, e a mola que traz de volta. */
const LAND = { perSpeed: 0.018, most: 0.17, stiff: 190, damp: 17 };
/** Pulo emendado em até este tempo no chão conta como sequência. */
const CHAIN = 0.22;
const MOST_CHAIN = 4;

export interface Leg {
  thigh: number;
  shin: number;
  /** Pra fora, em volta do eixo em pé. */
  turn: number;
}

export interface Steps {
  /** Quanto o quadril sobe ou desce além da altura normal. */
  bob: number;
  /** Balanço de um lado pro outro, de -1 a 1. */
  sway: number;
  left: Leg;
  right: Leg;
  /** De 0 a 1: no ar, e quanto está emendando pulo. */
  air: number;
  chain: number;
  /** Subindo (1) ou caindo (-1). */
  rise: number;
}

export interface Motion {
  speed: number;
  /** Altura dos pés, pra saber se sobe ou desce. */
  y: number;
  grounded: boolean;
  /** 1 andando pra frente, -1 de ré. */
  way: number;
  /** Altura do quadril acima do chão, sem contar o balanço. */
  hip: number;
  crouch: number;
}

/** As pernas: passo sem patinar, pulo, queda e bhop. */
export class Gait {
  private phase = 0;
  private run = 0;
  private air = 0;
  private rise = 0;
  private idle = Math.random() * 10;
  private dip = 0;
  private dipSpeed = 0;
  private lastY: number | null = null;
  private fall = 0;
  private wasGrounded = true;
  private groundedFor = 1;
  private hops = 0;
  private chain = 0;
  /** Qual perna vai na frente no pulo. Troca a cada um, que é o que dá ritmo no bhop. */
  private lead = 1;

  get running(): number {
    return this.run;
  }

  update({ speed, y, grounded, way, hip, crouch }: Motion, dt: number): Steps {
    const ease = (rate: number) => 1 - Math.exp(-rate * dt);
    const climb = this.lastY === null || dt <= 0 ? 0 : (y - this.lastY) / dt;
    this.lastY = y;
    if (!grounded) this.fall = Math.min(0, climb);
    this.touch(grounded, dt);
    this.idle += dt;
    this.run += ((grounded ? Math.min(1.35, speed / RUN_SPEED) : 0) - this.run) * ease(13);
    this.air += (Number(!grounded) - this.air) * ease(grounded ? 22 : 16);
    this.rise += (Math.max(-1, Math.min(1, climb / AIR.vertical)) - this.rise) * ease(14);
    this.chain += (Math.min(1, Math.max(0, this.hops - 1) / MOST_CHAIN) - this.chain) * ease(8);

    const stride = STEP.short + (STEP.long - STEP.short) * Math.min(1, this.run);
    // O pé de apoio anda pra trás na velocidade do chão, então não escorrega.
    if (grounded) this.phase += ((speed * dt) / stride) * (way < -0.3 ? -1 : 1);
    this.spring(dt);

    const { run, air } = this;
    const rest = Math.max(0, 1 - run * 2.5) * (1 - crouch);
    const breath = Math.sin(this.idle * BREATH.pace) * BREATH.depth * rest;
    const step = (Math.cos(this.phase * 2) * 0.5 - 0.5) * -0.045 * Math.min(1, run) * (1 - crouch * 0.6);
    const bob = breath + step - Math.min(1, run) * STEP.drop * (1 - crouch) - this.dip * (1 - air);
    const leg = (side: 1 | -1): Leg => {
      const angle = this.phase + (side > 0 ? Math.PI : 0);
      const lift = Math.max(0, -Math.sin(angle)) ** 0.8 * Math.min(1, run);
      const stand = side < 0 ? STANCE.ahead : STANCE.behind;
      const walked = Math.cos(angle) * stride * Math.min(1, run * 2) + stand * rest - lift * STEP.flick * run;
      const front = side === this.lead;
      const flown = (front ? AIR.front : AIR.back) * (0.55 + this.chain * 0.6) * (0.5 + this.rise * 0.5) + AIR.reach * (1 - this.rise);
      const tuck = (front ? AIR.tuck : AIR.backTuck) * (0.35 + Math.max(0, this.rise) * 0.8 + this.chain * 0.35);
      const forward = walked + (flown - walked) * air;
      const down = hip + bob - lift * STEP.lift * (0.5 + run * 0.6) * (1 - air) - tuck * air;
      const turn = -side * (STANCE.toes * rest + crouch * 0.42);
      return { ...bendLeg(THIGH, SHIN, forward, down), turn };
    };
    return { bob, sway: Math.sin(this.phase), left: leg(-1), right: leg(1), air, chain: this.chain, rise: this.rise };
  }

  private touch(grounded: boolean, dt: number): void {
    if (grounded && !this.wasGrounded) {
      this.dipSpeed += Math.min(LAND.most, -this.fall * LAND.perSpeed) * Math.sqrt(LAND.stiff) * 1.6;
      this.groundedFor = 0;
    }
    if (!grounded && this.wasGrounded) {
      this.hops = this.groundedFor < CHAIN ? this.hops + 1 : 1;
      this.lead = -this.lead;
    }
    if (grounded) this.groundedFor += dt;
    if (grounded && this.groundedFor > CHAIN) this.hops = 0;
    this.wasGrounded = grounded;
  }

  /** Amortecimento da queda: desce e volta, passando um tiquinho do ponto. */
  private spring(dt: number): void {
    for (let left = Math.min(dt, 0.1); left > 0; left -= 1 / 120) {
      const step = Math.min(left, 1 / 120);
      this.dipSpeed += (-this.dip * LAND.stiff - this.dipSpeed * LAND.damp) * step;
      this.dip += this.dipSpeed * step;
    }
  }
}
