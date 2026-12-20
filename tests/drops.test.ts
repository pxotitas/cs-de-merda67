import { expect, it } from 'vitest';
import { DROPS, Drops } from '../src/combat/drops';
import { History } from '../src/combat/history';
import { createCombat } from '../src/sim/combat';
import { createPlayer } from '../src/sim/player';
import { DEFAULT_LOADOUT, WEAPONS } from '../src/sim/weapons';

/** Pega uma coisa do chão e devolve quanto cada lugar ganhou. */
function pick(kind: (typeof DROPS)[number]): number[] {
  const combat = createCombat(DEFAULT_LOADOUT);
  const before = [...combat.reserve];
  const drops = new Drops();
  drops.add(DROPS.indexOf(kind), 0, 0, 0, 0);
  drops.step(1, [{ id: 0, team: 'blue', combat, history: new History(), shieldUntil: 0, body: createPlayer(0, 0, 0) }]);
  return combat.reserve.map((now, slot) => now - before[slot]);
}

it('cada coisa do chão só enche o lugar dela', () => {
  const [rifle, pistol] = DEFAULT_LOADOUT.map((index) => WEAPONS[index].mag);
  expect(pick('munição')).toEqual([rifle, pistol, 0, 0, 0]);
  expect(pick('granadas')).toEqual([0, 0, 0, 1, 0]);
  expect(pick('bugigangas')).toEqual([0, 0, 0, 0, 1]);
});
