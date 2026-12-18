import type { GameMap } from '../map/types';
import { IDLE_INPUT } from '../sim/types';
import { HostSession, type Brain } from './hostSession';
import type { LocalInput, Session, SessionHooks } from './session';

/** Semente dos quadros sorteados. O host manda a dele pra todos. */
export const newSeed = () => Math.floor(Math.random() * 100000);

const DUMMIES = 4;

/** Boneco de treino: alterna entre parar, andar de lado e agachar. Nunca atira. */
function dummyBrain(index: number): Brain {
  return (tick) => {
    const phase = Math.floor(tick / 45 + index * 1.7) % 6;
    return {
      pitch: 0,
      input: { ...IDLE_INPUT, yaw: Math.PI, right: [1, -1, 0, -1, 1, 0][phase], crouch: phase === 5 && index % 2 === 0 },
    };
  };
}

export function createSolo(map: GameMap, local: LocalInput, hooks: SessionHooks): Session {
  const session = new HostSession(map, newSeed(), 'você', local, hooks, undefined, true);
  for (let i = 0; i < DUMMIES; i++) session.addDummy(`boneco ${i + 1}`, 'red', dummyBrain(i));
  return session;
}
