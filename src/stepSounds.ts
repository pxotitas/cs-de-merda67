import type { GameAudio } from './audio/audio';
import { MOVE } from './sim/config';
import type { PlayerState } from './sim/types';

/** Pulo, queda e passos do jogador daqui. */
export function playStepSounds(audio: GameAudio, before: PlayerState, now: PlayerState): void {
  if (before.grounded && now.vy > 0) audio.play('jump', { gain: 0.35 });
  if (!before.grounded && now.grounded && before.vy < -4) audio.play('land', { gain: 0.8 });
  audio.setSteps(now.grounded && !now.crouched && Math.hypot(now.vx, now.vz) > MOVE.walkSpeed + 0.4);
}
