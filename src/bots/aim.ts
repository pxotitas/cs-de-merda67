import { TICK } from '../sim/config';
import type { Skill } from './skills';

const TAU = Math.PI * 2;
export const turnTo = (from: number, to: number) => ((((to - from + Math.PI) % TAU) + TAU) % TAU) - Math.PI;
/** Quanto da distância até o alvo a mira cobre por tick. */
const EASE = 0.22;

/** A mão do bot: vira com limite de velocidade, erra mais no susto e treme um pouco. */
export class Aim {
  yaw = 0;
  pitch = 0;
  private steady = 0;
  private readonly phase = Math.random() * 100;

  face(yaw: number): void {
    this.yaw = yaw;
    this.pitch = 0;
    this.steady = 0;
  }

  /** Perdeu o alvo: a próxima mira começa torta de novo. */
  startle(): void {
    this.steady = 0;
  }

  /** Vira pra lá. Devolve quanto ainda falta, em radianos. */
  turn(yaw: number, pitch: number, limit: number): number {
    const left = turnTo(this.yaw, yaw);
    const up = pitch - this.pitch;
    const step = limit * TICK;
    const clamp = (value: number) => Math.max(-step, Math.min(step, value * EASE));
    this.yaw += clamp(left);
    this.pitch += clamp(up);
    return Math.hypot(left, up);
  }

  /** Mira em alguém, com o erro da habilidade. */
  track(yaw: number, pitch: number, skill: Skill, tick: number): number {
    this.steady += TICK;
    const error = skill.error * (1 + (skill.startle - 1) * Math.exp(-this.steady / skill.settle));
    const t = tick * TICK + this.phase;
    const sideways = (Math.sin(t * 2.3) + Math.sin(t * 5.1 + 1.7) * 0.6) * error;
    const upward = (Math.sin(t * 2.9 + 4) + Math.sin(t * 4.3) * 0.6) * error * 0.6;
    return this.turn(yaw + sideways, pitch + upward, skill.turn);
  }
}
