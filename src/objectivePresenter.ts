import type { GameAudio } from './audio/audio';
import { BOMB_STATE, NOBODY, type BombView } from './combat/bomb';
import { FLAG_STATE, readFlags, type FlagsView } from './combat/flags';
import { sitesOf } from './map/sites';
import type { GameMap, Team } from './map/types';
import type { Session } from './session/session';
import type { Stage } from './render/stage';
import { BOMB } from './sim/config';
import { describeBomb, describeFlags, ObjectiveHud } from './ui/objectiveHud';
import type { Mark } from './ui/radar';

const BEEP_REACH = 12;
/** Segundos entre um bipe e outro, no começo e no fim do pavio. */
const BEEP = { slow: 1.1, fast: 0.14 };

export interface Holder {
  x: number;
  y: number;
  z: number;
  yaw: number;
}

/** Desenho, som e recado do objetivo de cada modo. */
export class ObjectivePresenter {
  private readonly hud = new ObjectiveHud();
  private flagStates = '';
  private beepIn = 0;
  private state: number = BOMB_STATE.loose;
  private leftAt = { seconds: 0, at: 0 };

  constructor(private readonly stage: Stage, private readonly audio: GameAudio) {}

  update({ map, bomb, flags, selfId, members }: Session, team: Team, placeOf: (id: number) => Holder | null, dt: number): void {
    this.stage.flags.update(flags, selfId, placeOf);
    this.updateBomb(map, bomb, selfId, placeOf, dt);
    const message = bomb ? describeBomb(bomb, selfId, team, members, this.onSite(map, bomb, placeOf(selfId)), sitesOf(map, bomb[5] === 0 ? 'blue' : 'red')) : flags ? describeFlags(flags, selfId, team, members) : null;
    this.hud.show(message, bomb && bomb[7] !== NOBODY ? bomb[8] : null);
    this.cheer(flags, team);
  }

  /** Barulho quando uma bandeira muda de mão. */
  private cheer(view: FlagsView | null, team: Team): void {
    const states = view ? readFlags(view).map(({ state }) => state).join('') : '';
    if (view && this.flagStates && states !== this.flagStates) {
      const own = readFlags(view).find((flag) => flag.team === team)!;
      const before = Number(this.flagStates[team === 'blue' ? 0 : 1]);
      const stolen = own.state === FLAG_STATE.carried && before !== FLAG_STATE.carried;
      this.audio.play(stolen ? 'bad_news' : 'good_news', { gain: 0.9 });
    }
    this.flagStates = states;
  }

  private updateBomb(map: GameMap, view: BombView | null, selfId: number, placeOf: (id: number) => Holder | null, dt: number): void {
    const now = performance.now() / 1000;
    const carrier = view?.[4] ?? NOBODY;
    this.stage.objective.update(map, view, carrier === NOBODY || carrier === selfId ? null : placeOf(carrier), now);
    if (!view) return;
    const [state, x, y, z, , , seconds] = view;
    if (state !== this.state) this.announce(state);
    this.state = state;
    if (state !== BOMB_STATE.armed) return;
    if (seconds !== this.leftAt.seconds) this.leftAt = { seconds, at: now };
    this.beepIn -= dt;
    if (this.beepIn > 0) return;
    const left = (seconds - (now - this.leftAt.at)) / (BOMB.fuseTicks / 60);
    this.beepIn = BEEP.fast + (BEEP.slow - BEEP.fast) * Math.max(0, left);
    this.audio.play('bomb_beep', { gain: 0.9, at: { x, y, z }, reach: BEEP_REACH });
  }

  private announce(state: number): void {
    if (state === BOMB_STATE.armed) this.audio.play('bomb_armed', { gain: 0.9 });
    if (state === BOMB_STATE.defused) this.audio.play('good_news', { gain: 0.9 });
  }

  private onSite(map: GameMap, view: BombView | null, self: Holder | null): boolean {
    if (!view || !self) return false;
    return sitesOf(map, view[5] === 0 ? 'blue' : 'red').some((site) => Math.hypot(site.x - self.x, site.z - self.z) < BOMB.siteRadius && Math.abs(site.y - self.y) < 1);
  }

  /** No radar: as bandeiras, ou os lugares de plantar e a bombona quando dá pra saber onde ela está. */
  marks({ map, bomb: view, flags }: Session): Mark[] {
    if (flags) return readFlags(flags).map(({ x, z, team }): Mark => ({ x, z, kind: `flag ${team}` }));
    if (!view) return [];
    const [state, x, , z, , attackers] = view;
    const loose = state === BOMB_STATE.loose || state === BOMB_STATE.armed;
    return [...sitesOf(map, attackers === 0 ? 'blue' : 'red').map((site): Mark => ({ x: site.x, z: site.z, kind: 'site', letter: site.letter })), ...(loose ? [{ x, z, kind: 'bomb' } as const] : [])];
  }
}
