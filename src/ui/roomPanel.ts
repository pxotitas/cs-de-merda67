import type { Member } from '../net/protocol';
import { loadText, saveText } from '../browser/storage';
import { find } from './dom';

const NAME_KEY = 'name';
const TEAM_SIZE = 5;

export interface RoomActions {
  create(name: string): Promise<void>;
  join(code: string, name: string): Promise<void>;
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
  private readonly code = find<HTMLInputElement>('#room-code');
  private readonly status = find<HTMLElement>('#room-status');
  private readonly teams = { blue: find<HTMLElement>('#team-blue'), red: find<HTMLElement>('#team-red') };

  constructor(private readonly actions: RoomActions) {
    this.name.value = loadText(NAME_KEY) ?? '';
    this.outside.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!this.code.value.trim()) {
        this.say('escreva o código da sala, ou crie uma.');
        this.code.focus();
        return;
      }
      this.attempt('entrando na sala', (name) => actions.join(this.code.value, name));
    });
    find('#create-room').addEventListener('click', () => this.attempt('criando a sala', (name) => actions.create(name)));
    find('#leave-room').addEventListener('click', () => actions.leave());
    find('#switch-team').addEventListener('click', () => actions.switchTeam());
    find('#copy-invite').addEventListener('click', async () => this.say(await actions.copyInvite()));
  }

  private attempt(progress: string, action: (name: string) => Promise<void>): void {
    const name = this.name.value.trim();
    if (!name) {
      this.say('escreva seu nome primeiro.');
      this.name.focus();
      return;
    }
    saveText(NAME_KEY, name);
    this.setBusy(true);
    this.say(progress);
    action(name)
      .then(() => this.say(''))
      .catch((error: Error) => this.say(error.message))
      .finally(() => this.setBusy(false));
  }

  private setBusy(busy: boolean): void {
    for (const control of this.outside.querySelectorAll<HTMLInputElement | HTMLButtonElement>('input, button')) control.disabled = busy;
  }

  say(message: string): void {
    this.status.textContent = message;
  }

  /** Quem abriu um convite só precisa dizer o nome. */
  invite(code: string): void {
    this.code.value = code;
    (this.name.value ? find<HTMLElement>('#join-room') : this.name).focus();
  }

  private isHost = false;

  setRoom(room: { code: string; isHost: boolean } | null): void {
    this.outside.hidden = room !== null;
    this.inside.hidden = room === null;
    this.isHost = room?.isHost ?? false;
    if (!room) return;
    find('#room-name').textContent = room.code;
    find('#room-hint').textContent = room.isHost
      ? 'você escolhe o mapa. a partida roda no seu PC: se você sair, a sala fecha.'
      : 'quem criou a sala escolhe o mapa.';
  }

  setMembers(members: readonly Member[], selfId: number): void {
    for (const team of ['blue', 'red'] as const) {
      const rows = members.filter((m) => m.team === team).map(({ id, name, playing, ping }) => {
        const row = document.createElement('li');
        row.classList.toggle('self', id === selfId);
        const detail = !playing ? 'no menu' : id === 0 ? 'host' : `${ping} ms`;
        for (const text of [id === selfId ? `${name} (você)` : name, detail]) {
          row.append(Object.assign(document.createElement('span'), { textContent: text }));
        }
        if (this.isHost && id !== selfId) {
          const kick = Object.assign(document.createElement('button'), { type: 'button', textContent: '×', ariaLabel: `tirar ${name} da sala`, title: 'tirar da sala' });
          kick.addEventListener('click', () => this.actions.kick(id));
          row.append(kick);
        }
        return row;
      });
      const free = TEAM_SIZE - rows.length;
      if (free > 0) {
        const textContent = free === 1 ? '1 vaga livre' : `${free} vagas livres`;
        rows.push(Object.assign(document.createElement('li'), { className: 'empty', textContent }));
      }
      this.teams[team].replaceChildren(...rows);
    }
  }
}
