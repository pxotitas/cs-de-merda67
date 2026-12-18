import type { GameAudio } from '../audio/audio';
import type { Team } from '../map/types';
import { PHASE, WINNERS, type MatchView } from '../session/match';
import { find } from './dom';
import { Silly } from './silly';

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
const TEAM_OF: readonly (Team | null)[] = [null, 'blue', 'red'];

/** Tempo, round e placar dos times no alto da tela, e o aviso grande quando um round acaba. */
export class MatchHud {
  private readonly bar = find<HTMLElement>('#match');
  private readonly banner = find<HTMLElement>('#round-banner');
  private readonly title = find<HTMLElement>('#round-banner strong');
  private readonly text = find<HTMLElement>('#round-banner p');
  private readonly silly = new Silly();
  private shown = '';
  private phase = -1;
  private round = 0;

  constructor(private readonly audio: GameAudio) {}

  clear(): void {
    this.phase = -1;
    this.round = 0;
  }

  update(match: MatchView | null, team: Team): void {
    this.bar.hidden = match === null;
    if (!match) {
      this.banner.hidden = true;
      return;
    }
    const key = match.join();
    if (key === this.shown) return;
    this.shown = key;
    const [phase, mode, round, rounds, seconds, blueWins, redWins, bluePoints, redPoints, winner] = match;
    const side = (className: string, wins: number, points: number) => {
      const element = Object.assign(document.createElement('span'), { className });
      element.append(Object.assign(document.createElement('b'), { textContent: String(wins) }), mode === 0 ? `${points} no round` : '');
      return element;
    };
    const middle = document.createElement('span');
    middle.append(Object.assign(document.createElement('time'), { textContent: phase === PHASE.playing ? clock(seconds) : 'intervalo' }), `round ${round} de ${rounds}`);
    this.bar.replaceChildren(side('blue-name', blueWins, bluePoints), middle, side('red-name', redWins, redPoints));
    this.bar.classList.toggle('ending', phase === PHASE.playing && seconds <= 10);
    this.changePhase(phase, round, rounds, winner, team, seconds);
  }

  private changePhase(phase: number, round: number, rounds: number, winner: number, team: Team, seconds: number): void {
    if (phase !== PHASE.playing) {
      this.text.textContent = phase === PHASE.over ? `próxima partida em ${seconds}` : `próximo round em ${seconds}`;
    }
    if (phase === this.phase && round === this.round) return;
    const joined = this.phase === -1;
    this.phase = phase;
    this.round = round;
    this.banner.hidden = phase === PHASE.playing;
    if (phase === PHASE.playing) {
      if (joined) return;
      this.audio.play(round === rounds && rounds > 1 ? 'voice_final' : 'voice_fight', { gain: 0.8 });
      return;
    }
    const won = TEAM_OF[winner] === team;
    const over = phase === PHASE.over;
    this.title.textContent = winner === 0 ? 'empate!' : over ? `${WINNERS[winner]} ganhou tudo!` : `round do ${WINNERS[winner]}`;
    this.banner.dataset.team = TEAM_OF[winner] ?? '';
    this.silly.dance(this.title);
    this.audio.play(over ? 'match_over' : won ? 'round_start' : 'round_over', { gain: 0.8 });
    if (winner === 0) this.audio.play('voice_tie', { gain: 0.8 });
    else if (over) this.audio.play('voice_over', { gain: 0.8 });
    if (won) this.silly.sheep();
  }
}
