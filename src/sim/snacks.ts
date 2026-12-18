import { COMBAT, PLAYER, SNACK } from './config';

/** Cada mapa usa as do tema dele. As grandes curam o dobro das pequenas. */
export const MEALS = ['coxinha', 'pão', 'espetinho', 'queijo', 'sanduíche', 'peixe', 'abóbora'] as const;
export const BITES = ['guaraná', 'maçã', 'coco', 'café', 'picolé'] as const;
export type SnackKind = (typeof MEALS)[number] | (typeof BITES)[number];

const healOf = (kind: SnackKind) => ((MEALS as readonly string[]).includes(kind) ? SNACK.meal : SNACK.bite);

export interface Snack {
  kind: SnackKind;
  at: readonly [x: number, y: number, z: number];
}

type Body = { x: number; y: number; z: number };

function inReach({ x, y, z }: Body, { at }: Snack): boolean {
  const height = at[1] - y;
  return Math.hypot(at[0] - x, at[2] - z) < SNACK.reach && height > -SNACK.reach && height < PLAYER.height;
}

/** O que está disponível no mapa. Só o host usa: os outros recebem a lista pronta. */
export class SnackShelf {
  private readonly backAt: number[];

  constructor(private readonly snacks: readonly Snack[]) {
    this.backAt = snacks.map(() => 0);
  }

  /** Vida depois de comer o que estiver ao alcance. De vida cheia, a comida fica pros outros. */
  eat(body: Body, health: number, tick: number): number {
    if (health <= 0 || health >= COMBAT.health) return health;
    const index = this.snacks.findIndex((snack, i) => tick >= this.backAt[i] && inReach(body, snack));
    if (index < 0) return health;
    this.backAt[index] = tick + SNACK.backTicks;
    return Math.min(COMBAT.health, health + healOf(this.snacks[index].kind));
  }

  /** Um bit por comida que já foi comida e ainda não voltou. */
  taken(tick: number): number {
    return this.backAt.reduce((bits, back, i) => (tick < back ? bits | (1 << i) : bits), 0);
  }
}
