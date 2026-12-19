import { BOT_KITS } from '../bots/arms';
import { BOTS } from '../bots/config';
import type { Navigator } from '../bots/navigator';
import type { BotLevel } from '../bots/skills';
import { Squad } from '../bots/squad';
import type { GameMap } from '../map/types';
import { CHARACTERS } from '../sim/characters';
import type { World } from '../sim/types';
import { HostSession } from './hostSession';
import type { LocalInput, Session, SessionHooks } from './session';

/** Semente dos quadros sorteados. O host manda a dele pra todos. */
export const newSeed = () => Math.floor(Math.random() * 100000);

const CREW = (
  [
    ['sargento lã', 'ovelha soldado'],
    ['seu bode', 'bode velho'],
    ['brabão', 'carneiro brabo'],
    ['cabritinho', 'cabrito'],
  ] as const
).map(([name, look]) => ({ name, look: CHARACTERS.indexOf(look) }));

/** level é lido o tempo todo: trocar nas opções vale na hora. */
export function createSolo(map: GameMap, local: LocalInput, hooks: SessionHooks, character: number, level: () => BotLevel, navigate: (map: GameMap, world: World) => Promise<Navigator>): Session {
  const squad = new Squad(level, () =>
    void navigate(map, session.world).then(
      (navigator) => (squad.navigator = navigator),
      (error: unknown) => console.error(error),
    ),
  );
  const session = new HostSession(map, newSeed(), { name: 'você', character }, local, squad.listen(hooks), undefined, true);
  for (let i = 0; i < BOTS.count; i++) session.addDummy(CREW[i].name, 'red', CREW[i].look, squad.brain(i), BOT_KITS[i]);
  return session;
}
