import { BOMB_STATE, NOBODY, type BombView } from '../combat/bomb';
import { FLAG_STATE, readFlags, type FlagsView } from '../combat/flags';
import { towards, type Site } from '../map/sites';
import type { Team } from '../map/types';
import type { Member } from '../net/protocol';
import { find } from './dom';

/** Recado e barra de progresso do objetivo. */
export class ObjectiveHud {
  private readonly root = find<HTMLElement>('#objective');
  private readonly text = find<HTMLElement>('#objective p');
  private readonly meter = find<HTMLElement>('#objective .meter');
  private readonly bar = find<HTMLElement>('#objective i');

  /** progress de 0 a 100, ou null sem barra. */
  show(message: string | null, progress: number | null): void {
    this.root.hidden = message === null;
    if (message === null) return;
    if (this.text.textContent !== message) this.text.textContent = message;
    this.meter.hidden = progress === null;
    if (progress !== null) this.bar.style.transform = `scaleX(${progress / 100})`;
  }
}

/** Nome da tecla de usar, que dá pra trocar nos controles. */
let useKey = 'E';
export function showUseKey(name: string): void {
  useKey = name;
}
export const useKeyName = (): string => useKey;

const nameIn = (members: readonly Member[]) => (id: number) => members.find((member) => member.id === id)?.name ?? 'alguém';

export function describeFlags(view: FlagsView, selfId: number, team: Team, members: readonly Member[]): string {
  const nameOf = nameIn(members);
  const flags = readFlags(view);
  const own = flags.find((flag) => flag.team === team)!;
  const theirs = flags.find((flag) => flag.team !== team)!;
  if (theirs.carrier === selfId) return own.state === FLAG_STATE.home ? 'corre com ela até a sua bandeira!' : 'a sua sumiu. recupere antes de marcar o ponto';
  if (own.state === FLAG_STATE.carried) return `${nameOf(own.carrier)} roubou a sua bandeira. pega!`;
  if (own.state === FLAG_STATE.loose) return `sua bandeira tá no chão. encosta nela, ou ela volta em ${own.seconds}`;
  if (theirs.state === FLAG_STATE.carried) return `${nameOf(theirs.carrier)} tá com a bandeira deles. protege!`;
  return theirs.state === FLAG_STATE.loose ? 'a bandeira deles tá no chão. pega!' : 'roube a bandeira do outro time';
}

export function describeBomb([state, , , , carrier, attackers, , worker]: BombView, selfId: number, team: Team, members: readonly Member[], onSite: boolean, [a, b]: readonly Site[]): string {
  const attacking = (attackers === 0 ? 'blue' : 'red') === team;
  const nameOf = nameIn(members);
  switch (state) {
    case BOMB_STATE.armed:
      if (worker === selfId) return 'desarmando. não solta!';
      if (worker !== NOBODY) return `${nameOf(worker)} tá desarmando`;
      return attacking ? 'não deixa ninguém desarmar' : `segure ${useKey} do lado da bombona pra desarmar`;
    case BOMB_STATE.defused:
      return 'desarmaram a bombona';
    case BOMB_STATE.gone:
      return 'já era';
    case BOMB_STATE.loose:
      return 'a bombona tá no chão. pega ela!';
    default:
      if (!attacking) return `proteja ${a.name} e ${b.name}`;
      if (worker === selfId) return 'plantando. fica parado!';
      if (carrier !== selfId) return `${nameOf(carrier)} tá com a bombona. acompanha!`;
      return onSite ? `segure ${useKey} parado pra plantar` : `você tá com a bombona. leve ${towards(a.name)} ou ${towards(b.name)}`;
  }
}
