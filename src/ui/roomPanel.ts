import { loadText, saveText } from '../browser/storage';
import type { Member } from '../net/protocol';
import { find } from './dom';

const NAME_KEY = 'name';
const TEAM_SIZE = 5;

export interface RoomActions {
  /** Abre a página de criar, ou de mudar a partida da sala. */
  edit(): void;
  /** Abre a página de entrar em sala. */
  openJoin(): void;
  leave(): void;
  switchTeam(): void;
  kick(id: number): void;
  copyInvite(): Promise<string>;
}

/** Painel "jogar com amigos": criar, entrar e ver quem está na sala. */
export class RoomPanel {
  private readonly outside = find<HTMLFormElement>('#room-out');
  private readonly inside = find<HTMLElement>('#room-in');
  private readonly name = find<HTMLInputElement>('#player-name');
  private readonly status = find<HTMLElement>('#room-status');
  private readonly teams = { blue: find<HTMLElement>('#team-blue'), red: find<HTMLElement>('#team-red') };
  private isHost = false;
  private account: string | null = null;

  constructor(private readonly actions: RoomActions) {
    this.name.value = loadText(NAME_KEY) ?? '';
    this.outside.addEventListener('submit', (e) => e.preventDefault());
    find('#open-join').addEventListener('click', () => this.nameOrAsk() && actions.openJoin());
    find('#open-create').addEventListener('click', () => this.nameOrAsk() && actions.edit());
    find('#edit-match').addEventListener('click', () => actions.edit());
    find('#leave-room').addEventListener('click', () => actions.leave());
    find('#switch-team').addEventListener('click', () => actions.switchTeam());
    find('#copy-invite').addEventListener('click', async () => this.say(await actions.copyInvite()));
  }

  /** Nome de quem joga, ou null depois de pedir pra pessoa escrever. */
  nameOrAsk(): string | null {
    const name = this.account ?? this.name.value.trim();
    if (!name) {
      this.say('escreva seu nome primeiro.');
      this.name.focus();
      return null;
    }
    if (!this.account) saveText(NAME_KEY, name);
    this.say('');
    return name;
  }

  get hasName(): boolean {
    return this.account !== null || this.name.value.trim() !== '';
  }

  say(message: string): void {
    this.status.textContent = message;
  }

  /** Quem abriu um convite sem ter dito o nome ainda. */
  askName(): void {
    this.say('te chamaram pra uma sala. escreva seu nome e clique em entrar.');
    this.name.focus();
  }

  /** Com conta, o nome vem dela e não dá pra trocar. */
  setAccount(name: string | null): void {
    this.account = name;
    find<HTMLElement>('#name-field').hidden = name !== null;
    const line = find<HTMLElement>('#playing-as');
    line.hidden = name === null;
    if (name) line.replaceChildren('jogando como ', Object.assign(document.createElement('b'), { textContent: name }));
  }

  setRoom(room: { code: string; isHost: boolean } | null): void {
    this.outside.hidden = room !== null;
    this.inside.hidden = room === null;
    this.isHost = room?.isHost ?? false;
    if (!room) return;
    find('#room-name').textContent = room.code;
    find<HTMLElement>('#edit-match').hidden = !room.isHost;
    find('#room-hint').textContent = room.isHost
      ? 'a partida roda no seu PC: se você sair, a sala fecha.'
      : 'quem criou a sala escolhe o modo e o mapa.';
  }

  /** O que está rolando na sala. */
  setMatch(text: string): void {
    const line = find('#room-mode');
    if (line.textContent !== text) line.textContent = text;
  }

  setRelayed(relayed: boolean): void {
    find<HTMLElement>('#room-relayed').hidden = !relayed;
  }

  setMembers(members: readonly Member[], selfId: number): void {
    for (const team of ['blue', 'red'] as const) {
      const rows = members.filter((m) => m.team === team).map((member) => this.row(member, selfId));
      const free = TEAM_SIZE - rows.length;
      if (free > 0) {
        const textContent = free === 1 ? '1 vaga livre' : `${free} vagas livres`;
        rows.push(Object.assign(document.createElement('li'), { className: 'empty', textContent }));
      }
      this.teams[team].replaceChildren(...rows);
    }
  }

  private row({ id, name, playing, ping, verified }: Member, selfId: number): HTMLLIElement {
    const row = document.createElement('li');
    row.classList.toggle('self', id === selfId);
    const label = Object.assign(document.createElement('span'), { textContent: id === selfId ? `${name} (você)` : name });
    if (verified) Object.assign(label, { className: 'verified', title: 'entrou com a conta' });
    const detail = !playing ? 'no menu' : id === 0 ? 'host' : `${ping} ms`;
    row.append(label, Object.assign(document.createElement('span'), { textContent: detail }));
    if (this.isHost && id !== selfId) {
      const kick = Object.assign(document.createElement('button'), { type: 'button', textContent: '×', ariaLabel: `tirar ${name} da sala`, title: 'tirar da sala' });
      kick.addEventListener('click', () => this.actions.kick(id));
      row.append(kick);
    }
    return row;
  }
}
