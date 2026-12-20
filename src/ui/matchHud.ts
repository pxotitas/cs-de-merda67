import type { GameAudio } from '../audio/audio';
import { BOMB_STATE, type BombView } from '../combat/bomb';
import type { Team } from '../map/types';
import { LADDER } from '../session/ladder';
import { MODES, PHASE, REASONS, WINNERS, type Reason, type MatchMode, type MatchView } from '../session/match';
import { FLAGS } from '../sim/config';
import { find } from './dom';
import { Silly } from './silly';

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
/** O que aparece embaixo dos rounds de cada time. */
function captionOf(mode: MatchMode, points: number): string {
  if (mode === 'mata-mata') return `${points} no round`;
  if (mode === 'rouba-bandeira') return `${points} de ${FLAGS.goal} bandeiras`;
  return mode === 'escadinha' ? `degrau ${points} de ${LADDER.length}` : '';
}

const WHY: Record<Reason, string> = { eliminação: 'não sobrou ninguém', tempo: 'acabou o tempo', estouro: 'a bombona estourou', desarme: 'desarmaram a bombona' };
const TEAM_OF: readonly (Team | null)[] = [null, 'blue', 'red'];
const GO_SHOWN_MS = 1600;
const TEAM_SHOWN_MS = 6000;
const TEAM_NAME: Record<Team, string> = { blue: 'azul', red: 'vermelho' };

/** Tempo, round e placar dos times no alto da tela, e o aviso grande quando um round acaba. */
export class MatchHud {
  private readonly bar = find<HTMLElement>('#match');
  private readonly banner = find<HTMLElement>('#round-banner');
  private readonly title = find<HTMLElement>('#round-banner strong');
  private readonly text = find<HTMLElement>('#round-banner p');
  private readonly tag = find<HTMLElement>('#team-tag');
  private readonly silly = new Silly();
  private shown = '';
  private phase = -1;
  private round = 0;
  private goTimer: ReturnType<typeof setTimeout> | undefined;
  private teamTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly audio: GameAudio) {}

  clear(): void {
    clearTimeout(this.goTimer);
    clearTimeout(this.teamTimer);
    this.tag.hidden = true;
    this.phase = -1;
    this.round = 0;
  }

  update(match: MatchView | null, team: Team, bomb: BombView | null): void {
    this.bar.hidden = match === null;
    if (!match) {
      this.banner.hidden = true;
      this.tag.hidden = true;
      return;
    }
    const armed = bomb?.[0] === BOMB_STATE.armed;
    const key = `${match.join()}${armed ? bomb[6] : ''}`;
    if (key === this.shown) return;
    this.shown = key;
    const [phase, mode, round, rounds, seconds, blueWins, redWins, bluePoints, redPoints, winner, reason] = match;
    const side = (className: string, wins: number, points: number) => {
      const element = Object.assign(document.createElement('span'), { className });
      element.append(Object.assign(document.createElement('b'), { textContent: String(wins) }), captionOf(MODES[mode], points));
      return element;
    };
    const middle = document.createElement('span');
    middle.append(Object.assign(document.createElement('time'), { textContent: phase === PHASE.freeze ? clock(seconds) : phase !== PHASE.playing ? 'intervalo' : armed ? `estoura em ${bomb[6]}` : clock(seconds) }), `round ${round} de ${rounds}`);
    this.bar.replaceChildren(side('blue-name', blueWins, bluePoints), middle, side('red-name', redWins, redPoints));
    this.bar.classList.toggle('ending', phase === PHASE.playing && (armed || seconds <= 10));
    this.changePhase(phase, round, rounds, winner, team, seconds, MODES[mode] === 'casual', reason, bomb);
  }

  private changePhase(phase: number, round: number, rounds: number, winner: number, team: Team, seconds: number, sides: boolean, reason: number, bomb: BombView | null): void {
    if (phase === PHASE.freeze) {
      this.prepare(round, seconds, team, bomb);
      return;
    }
    if (phase !== PHASE.playing) {
      const swap = sides && phase === PHASE.pause && round === Math.ceil(rounds / 2);
      const how = sides && reason > 0 ? `${WHY[REASONS[reason - 1]]}. ` : '';
      this.text.textContent = phase === PHASE.over ? `${how}próxima partida em ${seconds}` : `${how}${swap ? 'troca de lado' : 'próximo round'} em ${seconds}`;
    }
    if (phase === this.phase && round === this.round) return;
    const joined = this.phase === -1;
    const newMatch = joined || this.phase === PHASE.over;
    const thawed = this.phase === PHASE.freeze;
    this.phase = phase;
    this.round = round;
    clearTimeout(this.goTimer);
    this.banner.hidden = phase === PHASE.playing;
    if (phase === PHASE.playing) {
      if (newMatch && !thawed) this.showTeam(team);
      this.announceGo();
      if (joined) return;
      this.audio.play(round === rounds && rounds > 1 ? 'round_final' : 'round_go', { gain: 0.8 });
      return;
    }
    const won = TEAM_OF[winner] === team;
    const over = phase === PHASE.over;
    this.title.textContent = winner === 0 ? 'empate!' : over ? `${WINNERS[winner]} ganhou tudo!` : `round do ${WINNERS[winner]}`;
    this.banner.dataset.team = TEAM_OF[winner] ?? '';
    this.silly.dance(this.title);
    this.audio.play(winner === 0 ? 'round_tie' : over ? (won ? 'match_won' : 'match_lost') : won ? 'round_won' : 'round_lost', { gain: 0.8 });
    if (won) this.silly.sheep();
  }

  /** Casual: parado na base, comprando, com a contagem na tela. */
  private prepare(round: number, seconds: number, team: Team, bomb: BombView | null): void {
    clearTimeout(this.goTimer);
    if (this.phase === -1 || this.phase === PHASE.over) this.showTeam(team);
    this.phase = PHASE.freeze;
    this.round = round;
    const attacks = bomb !== null && (bomb[5] === 0 ? 'blue' : 'red') === team;
    this.title.textContent = String(seconds);
    this.text.textContent = attacks ? 'seu time ataca: plante a bombona' : 'seu time defende: não deixe plantar';
    this.banner.dataset.team = team;
    this.banner.hidden = false;
  }

  /** O "vai lá!" do começo do round: aparece um instante e some. */
  private showTeam(team: Team): void {
    clearTimeout(this.teamTimer);
    this.tag.textContent = `você é do time ${TEAM_NAME[team]}`;
    this.tag.dataset.team = team;
    this.tag.hidden = false;
    this.teamTimer = setTimeout(() => {
      this.tag.hidden = true;
    }, TEAM_SHOWN_MS);
  }

  private announceGo(): void {
    this.title.textContent = 'vai lá!';
    this.text.textContent = '';
    this.banner.dataset.team = '';
    this.banner.hidden = false;
    this.silly.dance(this.title);
    this.goTimer = setTimeout(() => {
      this.banner.hidden = true;
    }, GO_SHOWN_MS);
  }
}
