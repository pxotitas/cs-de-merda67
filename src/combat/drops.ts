import { isVacant } from '../sim/combat';
import { BARREL, COMBAT, PLAYER, SNACK } from '../sim/config';
import { FIRST_CONSUMABLE, WEAPONS } from '../sim/weapons';
import type { Fighter } from './referee';

/** A posição na lista é o número que viaja pela rede. */
export const DROPS = ['munição', 'curativo', 'granadas', 'bugigangas'] as const;
export type DropKind = (typeof DROPS)[number];
/** Quais lugares cada coisa enche. */
const FILLS: Record<Exclude<DropKind, 'curativo'>, readonly number[]> = { munição: [0, 1], granadas: [3], bugigangas: [4] };

interface Drop {
  id: number;
  kind: number;
  x: number;
  y: number;
  z: number;
  until: number;
}

function give({ combat }: Fighter, kind: DropKind): void {
  if (kind === 'curativo') {
    combat.health = Math.min(COMBAT.health, combat.health + BARREL.dropHeal);
    return;
  }
  for (const slot of FILLS[kind]) {
    if (!isVacant(combat, slot)) combat.reserve[slot] += slot >= FIRST_CONSUMABLE ? 1 : WEAPONS[combat.loadout[slot]].mag;
  }
}

/** O que os barris soltaram e ainda está no chão. Só o host mexe. */
export class Drops {
  private list: Drop[] = [];
  private nextId = 1;

  add(kind: number, x: number, y: number, z: number, tick: number): void {
    this.list.push({ id: this.nextId++, kind, x, y, z, until: tick + BARREL.dropTicks });
  }

  step(tick: number, fighters: readonly Fighter[]): void {
    this.list = this.list.filter((drop) => {
      if (tick >= drop.until) return false;
      const kind = DROPS[drop.kind];
      const taker = fighters.find(({ body, combat }) => {
        if (!body || combat.health <= 0 || (kind === 'curativo' && combat.health >= COMBAT.health)) return false;
        return Math.hypot(body.x - drop.x, body.z - drop.z) < SNACK.reach && Math.abs(body.y - drop.y) < PLAYER.height;
      });
      if (taker) give(taker, kind);
      return !taker;
    });
  }

  pack(): [number, number, number, number, number][] {
    return this.list.map(({ id, kind, x, y, z }) => [id, kind, x, y, z]);
  }
}
