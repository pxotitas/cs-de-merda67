import type { BotLevel } from '../bots/skills';
import { KartPilot } from '../kart/pilot';
import type { GameMap } from '../map/types';
import { CHARACTERS } from '../sim/characters';
import { HostSession } from './hostSession';
import { DEFAULT_RULES } from './match';
import type { LocalInput, Session, SessionHooks } from './session';
import { newSeed } from './solo';

const LAPS = 3;
const CREW = [
  ['sargento lã', 'ovelha soldado'],
  ['seu bode', 'bode velho'],
  ['brabão', 'carneiro brabo'],
  ['cabritinho', 'cabrito'],
  ['emília', 'ovelha emo'],
  ['doutor berro', 'bode executivo'],
  ['sombra', 'íbex ninja'],
] as const;
/** Do mais lerdo ao mais rápido do grid, por dificuldade. */
const PACES: Record<BotLevel, readonly [slowest: number, fastest: number]> = { parado: [0.55, 0.7], fácil: [0.72, 0.86], normal: [0.82, 0.96], difícil: [0.92, 1.1] };
const DRIFTS: Record<BotLevel, number> = { parado: 9, fácil: 0.6, normal: 0.42, difícil: 0.3 };

/** Corrida contra sete bots. A dificuldade é a mesma das opções, lida na largada. */
export function createSoloRace(map: GameMap, local: LocalInput, hooks: SessionHooks, character: number, level: BotLevel): Session {
  const session = new HostSession(map, newSeed(), { name: 'você', character }, local, hooks, undefined, true, { ...DEFAULT_RULES, mode: 'kart', rounds: LAPS, changeMap: false });
  const [slowest, fastest] = PACES[level];
  CREW.forEach(([name, look], i) => {
    const spread = i / (CREW.length - 1);
    const pilot = new KartPilot({ pace: fastest - (fastest - slowest) * spread, lane: ((i * 3) % 7) / 3 - 1, drifts: DRIFTS[level], patience: 130 + i * 47 });
    session.addDummy(name, i % 2 ? 'blue' : 'red', CHARACTERS.indexOf(look), (tick, { body, world }) => pilot.drive(tick, body, world.track!));
  });
  return session;
}
