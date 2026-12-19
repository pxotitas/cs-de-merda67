import { DRIVER_SEAT } from '../sim/cabin';
import { wearOf } from '../sim/carRide';
import { nearestCar } from '../sim/cars';
import { inKart, isRiding } from '../sim/drive';
import type { PlayerState, World } from '../sim/types';
import { nearestSpot } from '../sim/sit';
import { find } from './dom';
import { useKeyName } from './objectiveHud';

/** Acima disto, em metros por segundo, a dica some. */
const CRUISING = 3;

/** Dica de sentar, levantar, dirigir e descer. */
export class SitHint {
  private readonly root = find<HTMLElement>('#sit-hint');

  update(world: World, player: PlayerState, alive: boolean): void {
    const text = !alive ? null : this.ofCar(world, player) ?? this.ofSeat(world, player);
    this.root.hidden = !text;
    if (text && this.root.textContent !== text) this.root.textContent = text;
  }

  private ofCar(world: World, player: PlayerState): string | null {
    if (inKart(player)) return '';
    if (isRiding(player)) {
      if (Math.hypot(player.vx, player.vz) > CRUISING) return '';
      const car = world.cars?.[player.ride];
      if (player.seat === DRIVER_SEAT && car && wearOf(car).power === 0) return `esse carro já era. ${useKeyName()} pra descer`;
      return `${useKeyName()} pra descer, atirar ou mirar põe o corpo pra fora${player.seat === DRIVER_SEAT ? ', espaço é o freio de mão' : ''}`;
    }
    const near = player.grounded && player.sitting < 0 ? nearestCar(world, player) : null;
    return near && `${useKeyName()} pra ${near.seat === DRIVER_SEAT ? 'dirigir' : 'ir de carona'}`;
  }

  private ofSeat(world: World, player: PlayerState): string | null {
    return player.sitting >= 0 ? `${useKeyName()} ou pular pra levantar` : player.grounded && nearestSpot(world, player) >= 0 ? `${useKeyName()} pra sentar` : null;
  }
}