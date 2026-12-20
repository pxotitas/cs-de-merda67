import { blastPush, type Point } from '../combat/blast';
import { fly, fuseTicks, throwFrom } from '../combat/flight';
import type { Shot } from '../sim/combat';
import type { PlayerState, World } from '../sim/types';
import { WEAPONS, type Projectile } from '../sim/weapons';

/** Explosões que o convidado sabe que vão empurrar ele mesmo, antes do host contar. Sem isto o pulo de rojão sai atrasado. */
export class OwnBlasts {
  private list: { seq: number; at: Point; spec: Projectile }[] = [];

  constructor(private readonly world: World) {}

  /** seq é a entrada que atirou. O host voa o projétil já no mesmo tick. */
  launch({ weapon, rays: [ray], power }: Shot, seq: number, body: PlayerState): void {
    const spec = WEAPONS[weapon].projectile;
    if (!spec || spec.push === 0 || spec.effect === 'gust') return;
    const thing = throwFrom(this.world, ray, spec, power, body);
    const fuse = fuseTicks(spec);
    let ticks = 0;
    while (ticks < fuse && !fly(this.world, thing, spec, [])) ticks++;
    this.list.push({ seq: seq + ticks, at: { x: thing.x, y: thing.y, z: thing.z }, spec });
  }

  /** Chamar depois de andar a entrada seq, tanto na hora quanto ao refazer. */
  push(seq: number, body: PlayerState): void {
    for (const blast of this.list) if (blast.seq === seq) blastPush(this.world, blast.at, blast.spec, body);
  }

  /** O host já processou até aqui: o empurrão veio na posição dele. */
  forget(ack: number): void {
    this.list = this.list.filter(({ seq }) => seq > ack);
  }

  clear(): void {
    this.list = [];
  }
}
