import type { OpenRoom } from '../account/client';
import { loadText, saveText } from '../browser/storage';
import { findMap } from '../map';
import type { Member } from '../net/protocol';
import { find } from './dom';

const NAME_KEY = 'name';
const TEAM_SIZE = 5;

export interface RoomActions {
  /** Abre a página de criar, ou de mudar a partida da sala. */
  edit(): void;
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
  private readonly openRooms = find<HTMLElement>('#open-rooms');
  private readonly teams = { blue: find<HTMLElement>('#team-blue'), red: find<HTMLElement>('#team-red') };
  private isHost = false;
  private account: string | null = null;

  constructor(private readonly actions: RoomActions) {
    this.name.value = loadText(NAME_KEY) ?? '';
    this.outside.addEventListener('submit', (e) => {
      e.preventDefault();
      if (this.code.value.trim()) {
        this.join(this.code.value);
        return;
      }
      this.say('escreva o código da sala, ou crie uma.');
      this.code.focus();
    });
    find('#open-create').addEventListener('click', () => this.nameOrAsk() && actions.edit());
    find('#edit-match').addEventListener('click', () => actions.edit());
    find('#leave-room').addEventListener('click', () => actions.leave());
    find('#switch-team').addEventListener('click', () => actions.switchTeam());
    find('#copy-invite').addEventListener('click', async () => this.say(await actions.copyInvite()));
  }

  join(code: string): void {
    const name = this.nameOrAsk();
    if (!name) return;
    this.setBusy(true);
    this.say('entrando na sala');
    this.actions.join(code, name)
      .then(() => this.say(''))
      .catch((error: Error) => this.say(error.message))
      .finally(() => this.setBusy(false));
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

  /** Com conta, o nome vem dela e não dá pra trocar. */
  setAccount(name: string | null): void {
    this.account = name;
    find<HTMLElement>('#name-field').hidden = name !== null;
    const line = find<HTMLElement>('#playing-as');
    line.hidden = name === null;
    if (name) line.replaceChildren('jogando como ', Object.assign(document.createElement('b'), { textContent: name }));
    this.openRooms.hidden = name === null;
  }

  setOpenRooms(rooms: readonly OpenRoom[]): void {
    const rows = rooms.map(({ code, host, visibility, map, players }) => {
      const label = document.createElement('div');
      const kind = visibility === 'friends' ? 'amigos' : 'pública';
      label.append(`sala de ${host}`, Object.assign(document.createElement('small'), { textContent: `${findMap(map).name}, ${players} de 10, ${kind}` }));
      const enter = Object.assign(document.createElement('button'), { type: 'button', className: 'solid', textContent: 'entrar', ariaLabel: `entrar na sala de ${host}` });
      enter.addEventListener('click', () => this.join(code));
      const row = document.createElement('li');
      row.append(label, enter);
      return row;
    });
    if (rows.length === 0) {
      rows.push(Object.assign(document.createElement('li'), { className: 'empty', textContent: 'nenhuma agora. crie a primeira.' }));
    }
    find('#open-rooms ul').replaceChildren(...rows);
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
