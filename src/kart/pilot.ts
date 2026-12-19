import type { Command } from '../net/protocol';
import { IDLE_INPUT, type PlayerState } from '../sim/types';
import { KART_HANDLING } from '../sim/driveConfig';
import type { Track } from '../sim/track';

/** Um jeito de pilotar. */
export interface Style {
  /** Fração da velocidade em que tira o pé. */
  pace: number;
  /** De -1 a 1: por que lado da pista prefere andar. */
  lane: number;
  /** Curva mais fechada que isto vira derrapagem, em radianos até o ponto da frente. */
  drifts: number;
  /** Ticks entre uma tentativa e outra de usar o item. */
  patience: number;
}

const LOOK = { near: 8, perSpeed: 0.44 };
const FAR_LOOK = 2.1;
const DEAD_ZONE = 0.05;
const LANE_WIDTH = 0.55;
/** Parado por este tempo, dá ré. */
const STUCK_TICKS = 80;
const BACK_TICKS = 45;
/** Curva que pede pra tirar o pé, e a partir de que fração da velocidade. */
const LIFT_OFF = { bend: 1.25, share: 0.65 };

const shortest = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle));

/** Bot de kart: mira num ponto da pista à frente e vira pra ele. Não sabe nada que um jogador não veja. */
export class KartPilot {
  private stuck = 0;
  private backing = 0;

  constructor(private readonly style: Style) {}

  drive(tick: number, body: PlayerState, track: Track): Omit<Command, 'seq'> {
    const { pace, lane, drifts, patience } = this.style;
    const speed = Math.hypot(body.vx, body.vz);
    const place = track.locate(body.x, body.y, body.z);
    const reach = LOOK.near + speed * LOOK.perSpeed;
    const half = track.plan.width / 2;
    const weave = Math.sin(tick / 170 + lane * 9) * 0.25;
    const turnTo = (ahead: number) => {
      const spot = track.at(place.along + ahead, (lane + weave) * half * LANE_WIDTH);
      return shortest(Math.atan2(-(spot.x - body.x), -(spot.z - body.z)) - body.heading);
    };
    const turn = turnTo(reach);
    const bend = turnTo(reach * FAR_LOOK);
    const input = { ...IDLE_INPUT, yaw: body.heading };
    this.stuck = speed < 1.5 && body.spin === 0 ? this.stuck + 1 : 0;
    if (this.stuck > STUCK_TICKS) [this.stuck, this.backing] = [0, BACK_TICKS];
    if (this.backing > 0) {
      this.backing--;
      return { pitch: 0, input: { ...input, forward: -1, right: turn > 0 ? 1 : -1 } };
    }
    input.forward = speed > KART_HANDLING.top * pace || (Math.abs(bend) > LIFT_OFF.bend && speed > KART_HANDLING.top * LIFT_OFF.share) ? 0 : 1;
    input.right = Math.abs(turn) < DEAD_ZONE ? 0 : turn > 0 ? -1 : 1;
    const sameWay = body.drift === 0 || Math.sign(body.drift) === (turn > 0 ? -1 : 1);
    input.jump = Math.abs(turn) > drifts * (body.drift === 0 ? 1 : 0.4) && sameWay;
    input.fire = tick % patience === 0;
    return { pitch: 0, input };
  }
}
