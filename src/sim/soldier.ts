import { carrySpeed, stepCombat, type CombatState, type Shot } from './combat';
import { TICK } from './config';
import { inKart, isRiding, leaveCar } from './drive';
import { stepPlayer } from './player';
import { IDLE_INPUT, type PlayerInput, type PlayerState, type World } from './types';

/** Um tick inteiro de um jogador: corpo e arma. Morto só cai, e quem dirige fica com as mãos no volante. */
export function stepSoldier(p: PlayerState, c: CombatState, input: PlayerInput, pitch: number, world: World): Shot | null {
  const idle = { ...IDLE_INPUT, yaw: input.yaw };
  const alive = c.health > 0;
  if (!alive && isRiding(p) && !inKart(p)) leaveCar(p, world);
  stepPlayer(p, alive ? input : idle, world, TICK, carrySpeed(c));
  return stepCombat(c, p, alive && !isRiding(p) ? input : idle, pitch);
}
