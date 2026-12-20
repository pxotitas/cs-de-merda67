import type { Projectile, WeaponSpec } from './weapons';

const boom = (speed: number, gravity: number, bounce: number, fuse: number, radius: number, push: number): Projectile => ({ effect: 'blast', speed, gravity, bounce, fuse, radius, push });
const arrow = (speed: number, gravity: number): Projectile => ({ effect: 'arrow', speed, gravity, bounce: 0, fuse: 6, radius: 0, push: 0 });
/** Bolinha que anda devagar: dá pra ver chegando e desviar. */
const plasma = (speed: number): Projectile => ({ effect: 'plasma', speed, gravity: 0, bounce: 0, fuse: 2.5, radius: 0, push: 0 });

/** Segunda leva do arsenal. Entra depois da lista de weapons.ts, e arma nova continua entrando no fim. */
export const MORE_WEAPONS: readonly WeaponSpec[] = [
  { id: 'garrucha', name: 'garrucha', about: 'uma bala só, do tempo do vô. capricha', kind: 'pistola', damage: 78, falloff: 0.5, rpm: 100, mag: 1, reserve: 20, reload: 1.2, kick: 0.07, sway: 0.012, sound: 'heavy', pitch: 0.8 },
  { id: 'trinca-ferro', name: 'trinca-ferro', about: 'revólver de seis. cada tiro é um recado', kind: 'pistola', damage: 46, falloff: 0.85, rpm: 170, mag: 6, reload: 2.3, spread: 0.0035, moveSpread: 0.05, kick: 0.04, sway: 0.008, sound: 'heavy', pitch: 1.15 },
  { id: 'duas-caras', name: 'duas caras', about: 'uma em cada mão. mirar? pra quê', kind: 'pistola', damage: 24, rpm: 450, mag: 30, reload: 2.8, spread: 0.014, moveSpread: 0.015, zoom: [], pitch: 1.05 },
  { id: 'grampeador', name: 'grampeador', about: 'roubado do escritório. quietinho e irritante', kind: 'pistola', damage: 13, falloff: 0.45, rpm: 720, auto: true, mag: 40, reload: 1.8, spread: 0.014, kick: 0.008, sound: 'silenced', pitch: 1.5 },
  { id: 'faisca', name: 'faísca', about: 'plasma de bolso. tá sempre quentinha', kind: 'pistola', damage: 30, rpm: 300, mag: 14, reload: 1.7, spread: 0.004, sound: 'plasma', pitch: 1.25, projectile: plasma(48) },

  { id: 'uzinha', name: 'uzinha', about: 'pequena, barulhenta e acaba num piscar', kind: 'submetralhadora', damage: 15, falloff: 0.45, rpm: 900, mag: 32, reload: 1.9, spread: 0.022, moveSpread: 0.012, kick: 0.02, sway: 0.012, burst: 16, rest: 0.35, speed: 0.97, pitch: 1.3 },
  { id: 'pipoqueira', name: 'pipoqueira', about: 'estoura milho na cara dos outros', kind: 'submetralhadora', damage: 14, falloff: 0.5, rpm: 900, mag: 60, reload: 3.2, reserve: 120, spread: 0.026, burst: 24, rest: 0.6, speed: 0.89, pitch: 1.4 },
  { id: 'liquidificador', name: 'liquidificador', about: 'cinco velocidades, todas erradas', kind: 'submetralhadora', damage: 18, rpm: 720, mag: 45, reload: 2.7, spread: 0.015, kick: 0.013, sway: 0.016, burst: 18, rest: 0.5, pitch: 0.85 },
  { id: 'sussurro', name: 'sussurro', about: 'ninguém ouviu, ninguém viu', kind: 'submetralhadora', damage: 21, rpm: 600, mag: 25, reload: 2.2, spread: 0.008, kick: 0.013, sway: 0.006, sound: 'silenced', pitch: 1.1 },
  { id: 'vagalume', name: 'vaga-lume', about: 'cospe plasma sem parar. ilumina a festa', kind: 'submetralhadora', damage: 19, rpm: 600, mag: 35, reload: 2.4, spread: 0.014, kick: 0.01, sway: 0.006, sound: 'plasma', pitch: 1.45, projectile: plasma(42) },

  { id: 'plasmatico', name: 'plasmático', about: 'veio do futuro com a nota fiscal vencida', kind: 'fuzil', damage: 30, rpm: 400, mag: 24, reload: 2.5, spread: 0.003, kick: 0.018, sway: 0.006, burst: 12, rest: 0.5, sound: 'plasma', projectile: plasma(56) },
  { id: 'trombone', name: 'trombone', about: '80 balas e uma dor nas costas', kind: 'fuzil', damage: 23, rpm: 540, mag: 80, reserve: 80, reload: 4.6, draw: 1.1, spread: 0.008, moveSpread: 0.09, kick: 0.028, sway: 0.012, burst: 26, rest: 0.8, speed: 0.72, pitch: 0.8 },
  { id: 'tres-marias', name: 'três marias', about: 'de três em três, sempre juntas', kind: 'fuzil', damage: 29, rpm: 720, mag: 24, reload: 2.4, spread: 0.0025, kick: 0.017, sway: 0.004, burst: 3, rest: 0.3, sound: 'carbine', pitch: 1.1 },
  { id: 'bezerro', name: 'bezerro', about: 'fuzil filhote. leve e birrento', kind: 'fuzil', damage: 21, falloff: 0.7, rpm: 600, mag: 28, reload: 2.2, spread: 0.005, moveSpread: 0.035, speed: 0.93, sound: 'carbine', pitch: 1.2 },
  { id: 'tabuada', name: 'tabuada', about: 'um clique, um tiro. tem que saber contar', kind: 'fuzil', damage: 40, head: 2.2, falloff: 0.95, rpm: 230, auto: false, mag: 15, reload: 2.5, spread: 0.0018, kick: 0.034, sway: 0.005, zoom: [1.7], pitch: 0.95 },

  { id: 'bacamarte', name: 'bacamarte', about: 'prego, parafuso e fé', kind: 'escopeta', damage: 8, rpm: 60, mag: 1, reserve: 18, reload: 1.8, pellets: 20, spread: 0.085, kick: 0.09, pitch: 0.7 },
  { id: 'tamborzao', name: 'tamborzão', about: 'escopeta automática no ritmo do baile', kind: 'escopeta', damage: 8, rpm: 200, auto: true, mag: 12, reserve: 36, reload: 3.6, pellets: 8, spread: 0.055, kick: 0.035, speed: 0.82, pitch: 1.15 },
  { id: 'lanca-confete', name: 'lança-confete', about: 'parabéns! você morreu', kind: 'escopeta', damage: 4, rpm: 90, mag: 6, reload: 2.8, reserve: 24, pellets: 24, spread: 0.07, kick: 0.04, speed: 0.92, pitch: 1.35 },
  { id: 'sal-grosso', name: 'sal grosso', about: 'cano longo, arde de longe', kind: 'escopeta', damage: 13, falloff: 0.45, rpm: 75, mag: 5, reload: 3, reserve: 25, pellets: 7, spread: 0.022, pitch: 1.05 },
  { id: 'tres-canos', name: 'três canos', about: 'três tiros rápidos e um arrependimento', kind: 'escopeta', damage: 12, rpm: 260, mag: 3, reload: 2.6, reserve: 24, pellets: 9, spread: 0.06, kick: 0.06, speed: 0.89, pitch: 0.92 },

  { id: 'curiosa', name: 'curiosa', about: 'atira rápido e quer saber de tudo', kind: 'sniper', damage: 58, head: 2.5, rpm: 130, mag: 12, reload: 2.8, spread: 0.03, kick: 0.035, speed: 0.86, zoom: [3], pitch: 1.35 },
  { id: 'luneta-da-nasa', name: 'luneta da nasa', about: 'dá pra ver a formiga. andar é que é difícil', kind: 'sniper', damage: 150, rpm: 30, mag: 3, reserve: 12, reload: 4, draw: 1.3, speed: 0.7, zoom: [4, 11], pitch: 0.75 },
  { id: 'laser-de-gato', name: 'laser de gato', about: 'o bichinho corre atrás, o inimigo corre de medo', kind: 'sniper', damage: 76, falloff: 1, rpm: 60, mag: 6, reload: 2.6, kick: 0.012, sway: 0.002, sound: 'plasma', pitch: 0.65 },
  { id: 'chumbinho', name: 'chumbinho', about: 'a espingarda do quintal. não acorda ninguém', kind: 'sniper', damage: 66, rpm: 65, mag: 5, reload: 2.4, speed: 0.92, moveSpread: 0.07, zoom: [2.4], sound: 'silenced', pitch: 0.7 },
  { id: 'arpao', name: 'arpão', about: 'pescaria de longa distância', kind: 'sniper', damage: 108, rpm: 60, mag: 1, reserve: 14, reload: 1.9, zoom: [2.2], speed: 0.85, sound: 'bow', pitch: 0.7, projectile: arrow(85, 5) },

  { id: 'melanciao', name: 'melancião', about: 'sobe, desce e suja tudo', kind: 'lançador', damage: 125, rpm: 45, mag: 1, reserve: 9, reload: 2.2, speed: 0.72, pitch: 0.75, projectile: boom(21, 17, 0, 6, 5.2, 11) },
  { id: 'ovada', name: 'ovada', about: 'uma dúzia bem no alvo', kind: 'lançador', damage: 32, rpm: 240, auto: true, mag: 12, reserve: 36, reload: 2.8, speed: 0.86, pitch: 1.5, projectile: boom(27, 10, 0, 4, 1.7, 2) },
  { id: 'supernova', name: 'supernova', about: 'bola de plasma lenta. melhor não estar lá quando chegar', kind: 'lançador', damage: 112, rpm: 50, mag: 3, reserve: 9, reload: 3.4, sound: 'plasma', pitch: 0.5, projectile: boom(13, 0, 0, 5, 4.6, 9) },
  { id: 'bexiga', name: 'bexiga d’água', about: 'quase não dói, mas molha e empurra', kind: 'lançador', damage: 12, rpm: 110, mag: 6, reserve: 24, reload: 2.4, speed: 0.95, pitch: 1.3, projectile: boom(23, 14, 0, 4, 4, 15) },
  { id: 'caramuru', name: 'caramuru', about: 'uma caixa de foguete apontada pra frente', kind: 'lançador', damage: 46, rpm: 200, mag: 8, reserve: 16, reload: 3.6, spread: 0.03, sound: 'rocket', pitch: 1.5, projectile: boom(30, 0, 0, 2.2, 2.3, 4) },

  { id: 'besta', name: 'besta', about: 'já vem puxada. a besta é a arma', kind: 'arco', damage: 92, rpm: 60, mag: 1, reserve: 20, reload: 1.4, speed: 0.88, zoom: [1.8], pitch: 0.85, projectile: arrow(62, 7) },
  { id: 'estilingue', name: 'estilingue', about: 'pedrada com carinho', kind: 'arco', damage: 52, rpm: 150, mag: 1, reserve: 40, reload: 0.2, charge: 0.35, speed: 1, pitch: 1.5, projectile: arrow(38, 14) },
  { id: 'arco-iris', name: 'arco-íris', about: 'demora pra puxar, mas chega em qualquer lugar', kind: 'arco', damage: 118, rpm: 80, mag: 1, reserve: 16, reload: 0.5, charge: 1.4, speed: 0.88, zoom: [1.8], pitch: 0.75, projectile: arrow(78, 5) },
  { id: 'zarabatana', name: 'zarabatana', about: 'fiu. ninguém sabe de onde veio', kind: 'arco', damage: 40, rpm: 150, mag: 5, reserve: 25, reload: 1.8, speed: 1, sound: 'silenced', pitch: 1.8, projectile: arrow(44, 8) },
  { id: 'arco-de-bambu', name: 'arco de bambu', about: 'leve e ligeiro, pra quem atira correndo', kind: 'arco', damage: 64, rpm: 140, mag: 1, reserve: 28, reload: 0.25, charge: 0.5, speed: 1, pitch: 1.2, projectile: arrow(44, 11) },

  { id: 'frigideira', name: 'frigideira', about: 'antiaderente. o inimigo é que voa', kind: 'faca', damage: 36, rpm: 75, mag: 0, reload: 0, knock: 6, pitch: 0.75 },
  { id: 'rodo', name: 'rodo', about: 'longo alcance e chão limpinho', kind: 'faca', damage: 32, rpm: 70, mag: 0, reload: 0, range: 2.8, knock: 3, speed: 0.98 },
  { id: 'espadona', name: 'espadona', about: 'pesa, demora, resolve', kind: 'faca', damage: 72, rpm: 45, mag: 0, reload: 0, range: 2.5, speed: 0.94, pitch: 0.65 },
  { id: 'luva-de-boxe', name: 'luva de boxe', about: 'um, dois, um, dois', kind: 'faca', damage: 22, rpm: 180, mag: 0, reload: 0, range: 1.6, knock: 3, speed: 1.04, pitch: 1.1 },
  { id: 'guarda-chuva', name: 'guarda-chuva', about: 'cutuca bem no olho', kind: 'faca', damage: 34, rpm: 95, mag: 0, reload: 0, range: 2.3, pitch: 1.3 },
  { id: 'lanterna-laser', name: 'lanterna laser', about: 'faz vuum quando você não tá olhando', kind: 'faca', damage: 46, rpm: 80, mag: 0, reload: 0, range: 2.2, sound: 'plasma', pitch: 0.45 },

  { id: 'jaca', name: 'jaca', about: 'uma só. quando cai, muda o bairro', kind: 'granada', damage: 160, rpm: 60, mag: 1, reserve: 0, reload: 0.5, draw: 0.7, speed: 0.9, projectile: boom(13, 16, 0.2, 3.2, 7.5, 12) },
  { id: 'limao', name: 'limão azedo', about: 'estoura assim que encosta', kind: 'granada', damage: 78, rpm: 60, mag: 1, reserve: 1, reload: 0.5, projectile: boom(20, 15, 0, 5, 3.6, 6) },
  { id: 'busca-pe', name: 'busca-pé', about: 'quica sem parar. nem você sabe onde vai', kind: 'granada', damage: 85, rpm: 60, mag: 1, reserve: 2, reload: 0.4, projectile: boom(18, 13, 0.85, 3, 3.8, 6) },
  { id: 'globo', name: 'globo da balada', about: 'cega mais longe. fecha o olho você também', kind: 'granada', damage: 0, rpm: 60, mag: 1, reserve: 0, reload: 0.5, projectile: { effect: 'flash', speed: 15, gravity: 14, bounce: 0.5, fuse: 2, radius: 40, push: 0 } },
  { id: 'bolinha-de-plasma', name: 'bolinha de plasma', about: 'vai reto e explode no primeiro que encontrar', kind: 'granada', damage: 70, rpm: 60, mag: 1, reserve: 2, reload: 0.4, projectile: boom(24, 2, 0, 3, 3, 5) },

  { id: 'cafezinho', name: 'cafezinho', about: 'dois goles, 30 de vida cada', kind: 'bugiganga', damage: 0, rpm: 90, mag: 1, reload: 0.5, reserve: 1, heal: 30 },
  { id: 'feijoada', name: 'feijoada', about: 'cura tudo, mas pesa', kind: 'bugiganga', damage: 0, rpm: 30, mag: 1, reload: 1, reserve: 0, draw: 1.6, speed: 0.75, heal: 100 },
  { id: 'desentupidor', name: 'desentupidor', about: 'um pulo só, bem mais alto que o da mola', kind: 'bugiganga', damage: 0, rpm: 60, mag: 1, reload: 0.5, reserve: 0, projectile: { effect: 'spring', speed: 20, gravity: 12, bounce: 0, fuse: 4, radius: 4, push: 19 } },
  { id: 'extintor', name: 'extintor', about: 'fumaça na hora, no pé de quem precisar', kind: 'bugiganga', damage: 0, rpm: 60, mag: 1, reload: 0.5, reserve: 1, projectile: { effect: 'smoke', speed: 9, gravity: 18, bounce: 0.1, fuse: 0.45, radius: 3.6, push: 0 } },
  { id: 'cama-elastica', name: 'cama elástica', about: 'três pulinhos de bolso', kind: 'bugiganga', damage: 0, rpm: 80, mag: 1, reload: 0.4, reserve: 3, projectile: { effect: 'spring', speed: 22, gravity: 12, bounce: 0, fuse: 4, radius: 3, push: 9 } },
];
