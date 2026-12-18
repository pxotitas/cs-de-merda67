import { carrySpeed, stepCombat, type CombatState, type Shot } from './combat';
import { TICK } from './config';
import { stepPlayer } from './player';
import { IDLE_INPUT, type PlayerInput, type PlayerState, type World } from './types';

/** Um tick inteiro de um jogador: corpo e arma. Morto só cai. */
export function stepSoldier(p: PlayerState, c: CombatState, input: PlayerInput, pitch: number, world: World): Shot | null {
  const wanted = c.health > 0 ? input : { ...IDLE_INPUT, yaw: input.yaw };
  stepPlayer(p, wanted, world, TICK, carrySpeed(c));
  return stepCombat(c, p, wanted, pitch);
}
