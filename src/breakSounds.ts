import type { SoundName } from './audio/audio';
import type { Stuff } from './map/breaks';

export const BREAK_SOUNDS: Record<Stuff, SoundName> = {
  madeira: 'break_wood',
  vidro: 'break_glass',
  barro: 'break_clay',
  plástico: 'break_plastic',
  neve: 'break_snow',
  abóbora: 'break_snow',
  metal: 'clang',
  concreto: 'break_clay',
};
