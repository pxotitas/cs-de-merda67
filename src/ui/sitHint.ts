import type { PlayerState, World } from '../sim/types';
import { nearestSpot } from '../sim/sit';
import { find } from './dom';
import { useKeyName } from './objectiveHud';

/** Dica de sentar e de levantar, perto de um assento. */
export class SitHint {
  private readonly root = find<HTMLElement>('#sit-hint');

  update(world: World, player: PlayerState, alive: boolean): void {
    const text = !alive ? null : player.sitting >= 0 ? `${useKeyName()} ou pular pra levantar` : player.grounded && nearestSpot(world, player) >= 0 ? `${useKeyName()} pra sentar` : null;
    this.root.hidden = text === null;
    if (text !== null && this.root.textContent !== text) this.root.textContent = text;
  }
}