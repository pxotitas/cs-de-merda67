import type { GameMap } from '../map/types';
import { CHARACTERS } from '../sim/characters';
import { IDLE_INPUT } from '../sim/types';
import { HostSession, type Brain } from './hostSession';
import type { LocalInput, Session, SessionHooks } from './session';

/** Semente dos quadros sorteados. O host manda a dele pra todos. */
export const newSeed = () => Math.floor(Math.random() * 100000);

const DUMMIES = 4;
const DUMMY_LOOKS = (['ovelha soldado', 'bode velho', 'carneiro brabo', 'cabrito'] as const).map((name) => CHARACTERS.indexOf(name));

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

export function createSolo(map: GameMap, local: LocalInput, hooks: SessionHooks, character: number): Session {
  const session = new HostSession(map, newSeed(), { name: 'você', character }, local, hooks, undefined, true);
  for (let i = 0; i < DUMMIES; i++) session.addDummy(`boneco ${i + 1}`, 'red', DUMMY_LOOKS[i], dummyBrain(i));
  return session;
}
