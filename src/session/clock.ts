import { TICK } from '../sim/config';

const MAX_FRAME = 0.25;

/** Transforma tempo de quadro em ticks fixos. */
export class TickClock {
  private pending = 0;

  get alpha(): number {
    return this.pending / TICK;
  }

  run(dt: number, tick: () => void): void {
    this.pending += Math.min(dt, MAX_FRAME);
    while (this.pending >= TICK) {
      this.pending -= TICK;
      tick();
    }
  }
}
