import { carrySpeed, stepCombat, type CombatState, type Shot } from './combat';
import { TICK } from './config';
import { LEAN } from './cabin';
import { leaveCar } from './carRide';
import { inCar, isRiding } from './drive';
import { stepPlayer } from './player';
import { IDLE_INPUT, type PlayerInput, type PlayerState, type World } from './types';

/** Dentro do carro dá pra trocar de arma e recarregar, mas só atira quem já está com o corpo pra fora. */
function handsOf(p: PlayerState, input: PlayerInput, idle: PlayerInput): PlayerInput {
  if (!isRiding(p) || (inCar(p) && p.out >= LEAN.ticks)) return input;
  return inCar(p) ? { ...idle, slot: input.slot, reload: input.reload } : idle;
}

/** Antes do round começar dá pra olhar, agachar, trocar de arma e recarregar. Andar e atirar, não. */
const rooted = (input: PlayerInput): PlayerInput => ({ ...input, forward: 0, right: 0, jump: false, sprint: false, fire: false, alt: false, use: false });

/** Um tick inteiro de um jogador: corpo e arma. Morto só cai. */
export function stepSoldier(p: PlayerState, c: CombatState, wanted: PlayerInput, pitch: number, world: World): Shot | null {
  const input = world.held && !isRiding(p) ? rooted(wanted) : wanted;
  const idle = { ...IDLE_INPUT, yaw: input.yaw };
  const alive = c.health > 0;
  if (!alive && inCar(p)) leaveCar(p, world);
  stepPlayer(p, alive ? input : idle, world, TICK, carrySpeed(c));
  return stepCombat(c, p, alive ? handsOf(p, input, idle) : idle, pitch);
}
