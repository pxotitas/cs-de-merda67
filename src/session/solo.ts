import type { GameMap } from '../map/types';
import { HostSession } from './hostSession';
import type { LocalInput, Session, SessionHooks } from './session';

/** Semente dos quadros sorteados. O host manda a dele pra todos. */
export const newSeed = () => Math.floor(Math.random() * 100000);

export function createSolo(map: GameMap, local: LocalInput, hooks: SessionHooks): Session {
  return new HostSession(map, newSeed(), 'você', local, hooks);
}
