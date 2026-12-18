import { RUN_SPEED, UNITS_PER_METER } from '../sim/config';
import type { PlayerState } from '../sim/types';
import { find } from './dom';
import type { Settings } from './settings';

export class Hud {
  private readonly crosshair = find<SVGElement>('#crosshair');
  private readonly speed = find<HTMLElement>('#speed');
  private readonly radar = find<HTMLElement>('#radar');
  private readonly stamina = find<HTMLElement>('#stamina');
  private readonly breath = find<HTMLElement>('#stamina i');
  private shownStamina = 1;
  private gap = 0;
  private shownGap = -1;

  apply({ radar, speedometer }: Settings): void {
    this.radar.hidden = !radar;
    this.speed.hidden = !speedometer;
  }

  update(player: PlayerState, dt: number): void {
    const speed = Math.hypot(player.vx, player.vz);
    const target = Math.min(1, speed / RUN_SPEED) * 6 + (player.grounded ? 0 : 6) - (player.crouched ? 1.5 : 0);
    this.gap += (target - this.gap) * (1 - Math.exp(-16 * dt));
    const gap = Math.round(this.gap * 2) / 2;
    if (gap !== this.shownGap) this.crosshair.style.setProperty('--gap', `${gap}px`);
    this.shownGap = gap;
    if (player.stamina !== this.shownStamina) {
      this.shownStamina = player.stamina;
      this.breath.style.transform = `scaleX(${player.stamina})`;
      this.stamina.ariaValueNow = String(Math.round(player.stamina * 100));
      this.stamina.classList.toggle('on', player.stamina < 1);
      this.stamina.classList.toggle('winded', player.winded);
    }
    const text = String(Math.round(speed * UNITS_PER_METER));
    if (this.speed.textContent !== text) this.speed.textContent = text;
  }
}
