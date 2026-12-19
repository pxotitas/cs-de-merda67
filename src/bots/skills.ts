/** parado: bonecos de treino que não atiram, pra testar arma. */
export const BOT_LEVELS = ['parado', 'fácil', 'normal', 'difícil'] as const;
export type BotLevel = (typeof BOT_LEVELS)[number];

export interface Skill {
  /** Segundos entre ver e reagir. */
  reaction: number;
  /** Velocidade máxima de virar a mira, em radianos por segundo. */
  turn: number;
  /** Erro da mira já firme, em radianos, e quantas vezes maior ele é no susto. */
  error: number;
  startle: number;
  /** Segundos até a mira firmar. */
  settle: number;
  /** Quanto do coice ele segura, de 0 a 1. */
  control: number;
  /** Tiros por rajada de longe, e a pausa entre elas. */
  burst: number;
  pause: number;
  /** Chance de mirar na cabeça. */
  head: number;
  /** Até onde enxerga. */
  sight: number;
  /** Quantos vão pra cima ao mesmo tempo. O resto cerca. */
  pushers: number;
  /** Abaixo desta vida procura abrigo. */
  scared: number;
  /** Chance de jogar granada em quem se escondeu. */
  grenade: number;
}

export const SKILLS: Record<Exclude<BotLevel, 'parado'>, Skill> = {
  fácil: { reaction: 0.75, turn: 3.2, error: 0.05, startle: 3, settle: 1.1, control: 0.3, burst: 3, pause: 0.8, head: 0, sight: 32, pushers: 1, scared: 30, grenade: 0.1 },
  normal: { reaction: 0.5, turn: 4.5, error: 0.035, startle: 2.6, settle: 0.8, control: 0.55, burst: 4, pause: 0.5, head: 0.12, sight: 45, pushers: 2, scared: 40, grenade: 0.3 },
  difícil: { reaction: 0.26, turn: 8, error: 0.016, startle: 2.2, settle: 0.5, control: 0.8, burst: 6, pause: 0.3, head: 0.35, sight: 60, pushers: 3, scared: 45, grenade: 0.5 },
};
