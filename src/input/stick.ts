import type { Action } from './bindings';

/** Fração do raio da alavanca. */
const DEAD = 0.2;
const SILENT = 0.5;
const RUN = 1.15;
/** Seno de 22,5 graus: divide a volta em oito direções iguais. */
const SECTOR = Math.sin(Math.PI / 8);

export interface StickState {
  held: readonly Action[];
  sprint: boolean;
}

/** x pra direita e y pra baixo, como na tela, em raios da alavanca. Pouco anda em silêncio, e além da borda corre. */
export function readStick(x: number, y: number): StickState {
  const reach = Math.hypot(x, y);
  if (reach < DEAD) return { held: [], sprint: false };
  const held: Action[] = [];
  const [across, down] = [x / reach, y / reach];
  if (down < -SECTOR) held.push('forward');
  if (down > SECTOR) held.push('back');
  if (across < -SECTOR) held.push('left');
  if (across > SECTOR) held.push('right');
  if (reach < SILENT) held.push('walk');
  return { held, sprint: reach > RUN && down < -SECTOR };
}
