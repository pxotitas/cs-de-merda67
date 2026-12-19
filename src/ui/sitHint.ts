import { nearestCar } from '../sim/cars';
import { inKart, isRiding } from '../sim/drive';
import type { PlayerState, World } from '../sim/types';
import { nearestSpot } from '../sim/sit';
import { find } from './dom';
import { useKeyName } from './objectiveHud';

/** Dica de sentar, levantar, dirigir e descer. */
export class SitHint {
  private readonly root = find<HTMLElement>('#sit-hint');

  update(world: World, player: PlayerState, alive: boolean): void {
    const text = !alive ? null : isRiding(player) ? (inKart(player) || Math.hypot(player.vx, player.vz) > 3 ? null : `${useKeyName()} pra descer, espaço é o freio de mão`) : player.grounded && player.sitting < 0 && nearestCar(world, player) >= 0 ? `${useKeyName()} pra dirigir` : player.sitting >= 0 ? `${useKeyName()} ou pular pra levantar` : player.grounded && nearestSpot(world, player) >= 0 ? `${useKeyName()} pra sentar` : null;
    this.root.hidden = text === null;
    if (text !== null && this.root.textContent !== text) this.root.textContent = text;
  }
}