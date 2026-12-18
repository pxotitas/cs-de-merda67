import type { PlayerState } from '../sim/types';
import { find } from './dom';
import type { Settings } from './settings';

/** Velocidade no jeito antigo: correndo normal dá 250. */
const UNITS_PER_METER = 250 / 5.6;

export class Hud {
  private readonly crosshair = find<SVGElement>('#crosshair');
  private readonly speed = find<HTMLElement>('#speed');
  private readonly radar = find<HTMLElement>('#radar');
  private gap = 0;
  private shownGap = -1;

  apply({ radar, speedometer }: Settings): void {
    this.radar.hidden = !radar;
    this.speed.hidden = !speedometer;
  }

  update(player: PlayerState, dt: number): void {
    const speed = Math.hypot(player.vx, player.vz);
    const target = Math.min(1, speed / 5.6) * 6 + (player.grounded ? 0 : 6) - (player.crouched ? 1.5 : 0);
    this.gap += (target - this.gap) * (1 - Math.exp(-16 * dt));
    const gap = Math.round(this.gap * 2) / 2;
    if (gap !== this.shownGap) this.crosshair.style.setProperty('--gap', `${gap}px`);
    this.shownGap = gap;
    const text = String(Math.round(speed * UNITS_PER_METER));
    if (this.speed.textContent !== text) this.speed.textContent = text;
  }
}
