import type { Projectile, WeaponSpec } from './weapons';

const thrown = (effect: Projectile['effect'], speed: number, fuse: number, radius: number, push: number): Projectile => ({ effect, speed, gravity: speed > 0 ? 14 : 0, bounce: 0, fuse, radius, push });

/** Terceira leva do arsenal. Arma nova continua entrando no fim. */
export const GOOFY_WEAPONS: readonly WeaponSpec[] = [
  { id: 'energetico', name: 'energético do posto', about: 'sete segundos correndo mais que o juízo', kind: 'bugiganga', damage: 0, rpm: 60, mag: 1, reserve: 0, reload: 0.5, rush: 7 },
  { id: 'refri-com-menta', name: 'refri com menta', about: 'mira pra onde quer ir e abre a tampa', kind: 'bugiganga', damage: 0, rpm: 60, mag: 1, reserve: 2, reload: 0.4, dash: 15 },
  { id: 'berrante', name: 'berrante', about: 'um sopro e some todo mundo de perto', kind: 'bugiganga', damage: 0, rpm: 50, mag: 1, reserve: 2, reload: 0.6, projectile: thrown('gust', 0, 0.02, 7, 17) },
  { id: 'ralo', name: 'ralo do universo', about: 'puxa todo mundo pro mesmo lugar. combina com granada', kind: 'bugiganga', damage: 0, rpm: 60, mag: 1, reserve: 1, reload: 0.5, projectile: thrown('pull', 19, 4, 8, -15) },
  { id: 'atalho', name: 'atalho', about: 'joga a porta e sai do outro lado dela', kind: 'bugiganga', damage: 0, rpm: 60, mag: 1, reserve: 0, reload: 0.5, projectile: thrown('warp', 20, 4, 0, 0) },
];
