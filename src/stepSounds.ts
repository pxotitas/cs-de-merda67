import type { GameAudio } from './audio/audio';
import type { PlayerState } from './sim/types';

/** Pulo e queda do jogador daqui, na hora do tick. Os passos ficam em footsteps.ts. */
export function playStepSounds(audio: GameAudio, before: PlayerState, now: PlayerState): void {
  if (before.grounded && now.vy > 0) audio.play('jump', { gain: 0.35 });
  if (!before.grounded && now.grounded && before.vy < -4) audio.play('land', { gain: 0.8 });
}
