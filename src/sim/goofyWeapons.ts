import type { Projectile, WeaponSpec } from './weapons';

const thrown = (effect: Projectile['effect'], speed: number, fuse: number, radius: number, push: number): Projectile => ({ effect, speed, gravity: speed > 0 ? 14 : 0, bounce: 0, fuse, radius, push });

/** Terceira leva do arsenal. Arma nova continua entrando no fim. */
export const GOOFY_WEAPONS: readonly WeaponSpec[] = [
  { id: 'bacalhau', name: 'bacalhau', about: 'tapa salgado. o cheiro fica', kind: 'faca', damage: 28, rpm: 105, mag: 0, reload: 0, range: 2.1, knock: 5, speed: 1.02, pitch: 0.9 },
  { id: 'berimbau', name: 'berimbau', about: 'toca, ginga e acerta de longe', kind: 'faca', damage: 37, rpm: 78, mag: 0, reload: 0, range: 2.7, pitch: 1.2 },
  { id: 'guitarra', name: 'guitarra do vizinho', about: 'três da manhã e ele não para. agora você entende', kind: 'faca', damage: 63, rpm: 52, mag: 0, reload: 0, range: 2.3, knock: 5, speed: 0.95, pitch: 0.7 },
  { id: 'foice', name: 'foice', about: 'veio buscar alguém, só não lembra quem', kind: 'faca', damage: 66, rpm: 50, mag: 0, reload: 0, range: 2.7, speed: 0.96, pitch: 0.75 },
  { id: 'linguica', name: 'nunchaku de linguiça', about: 'arte marcial de churrasco. bate sem parar', kind: 'faca', damage: 19, rpm: 210, mag: 0, reload: 0, range: 1.8, speed: 1.05, pitch: 1.35 },
  { id: 'taco-de-sinuca', name: 'taco de sinuca', about: 'o mais comprido do bar. bola oito, caçapa do canto', kind: 'faca', damage: 29, rpm: 82, mag: 0, reload: 0, range: 3.1, pitch: 1.4 },
  { id: 'pa', name: 'pá do coveiro', about: 'resolve o antes e o depois', kind: 'faca', damage: 50, rpm: 66, mag: 0, reload: 0, range: 2.4, knock: 3, speed: 0.97, pitch: 0.7 },
  { id: 'rolo', name: 'rolo de macarrão', about: 'passado de mãe pra filho, geralmente na cabeça', kind: 'faca', damage: 43, rpm: 80, mag: 0, reload: 0, knock: 4, pitch: 0.95 },
  { id: 'motosserra', name: 'motosserra do tio', about: 'encosta e segura. pesa e assusta', kind: 'faca', damage: 9, rpm: 460, mag: 0, reload: 0, range: 1.9, speed: 0.9, sound: 'saw' },
  { id: 'placa', name: 'placa de pare', about: 'o inimigo não obedece, mas voa', kind: 'faca', damage: 48, rpm: 58, mag: 0, reload: 0, range: 2.4, knock: 9, speed: 0.94, pitch: 0.6 },

  { id: 'energetico', name: 'energético do posto', about: 'sete segundos correndo mais que o juízo', kind: 'bugiganga', damage: 0, rpm: 60, mag: 1, reserve: 0, reload: 0.5, rush: 7 },
  { id: 'refri-com-menta', name: 'refri com menta', about: 'mira pra onde quer ir e abre a tampa', kind: 'bugiganga', damage: 0, rpm: 60, mag: 1, reserve: 2, reload: 0.4, dash: 15 },
  { id: 'berrante', name: 'berrante', about: 'um sopro e some todo mundo de perto', kind: 'bugiganga', damage: 0, rpm: 50, mag: 1, reserve: 2, reload: 0.6, projectile: thrown('gust', 0, 0.02, 7, 17) },
  { id: 'ralo', name: 'ralo do universo', about: 'puxa todo mundo pro mesmo lugar. combina com granada', kind: 'bugiganga', damage: 0, rpm: 60, mag: 1, reserve: 1, reload: 0.5, projectile: thrown('pull', 19, 4, 8, -15) },
  { id: 'atalho', name: 'atalho', about: 'joga a porta e sai do outro lado dela', kind: 'bugiganga', damage: 0, rpm: 60, mag: 1, reserve: 0, reload: 0.5, projectile: thrown('warp', 20, 4, 0, 0) },
];
