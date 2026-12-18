import type { OpenRoom } from '../account/client';
import type { Visibility } from '../account/gate';
import { loadText, saveText } from '../browser/storage';
import { findMap } from '../map';
import type { Member } from '../net/protocol';
import { find } from './dom';

const NAME_KEY = 'name';
const TEAM_SIZE = 5;
const HINTS: Record<Visibility, string> = {
  private: 'só entra quem tiver o convite.',
  friends: 'aparece pros seus amigos, e só eles entram.',
  public: 'aparece pra qualquer um com conta. quem entra consegue descobrir seu IP, como em todo jogo direto entre PCs.',
};

export interface RoomActions {
  create(name: string, visibility: Visibility): Promise<void>;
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
  private readonly choices = [...document.querySelectorAll<HTMLInputElement>('input[name=visibility]')];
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
    find('#create-room').addEventListener('click', () => {
      this.attempt('criando a sala', (name) => actions.create(name, this.visibility));
    });
    for (const choice of this.choices) choice.addEventListener('change', () => this.explain());
    find('#leave-room').addEventListener('click', () => actions.leave());
    find('#switch-team').addEventListener('click', () => actions.switchTeam());
    find('#copy-invite').addEventListener('click', async () => this.say(await actions.copyInvite()));
    this.explain();
  }

  private get visibility(): Visibility {
    return this.choices.find((choice) => choice.checked)!.value as Visibility;
  }

  private explain(): void {
    const { visibility } = this;
    const locked = visibility !== 'private' && !this.account;
    find('#visibility-hint').textContent = locked ? 'pra esse tipo de sala, entre na sua conta primeiro.' : HINTS[visibility];
    find<HTMLButtonElement>('#create-room').disabled = locked;
  }

  join(code: string): void {
    this.attempt('entrando na sala', (name) => this.actions.join(code, name));
  }

  private attempt(progress: string, action: (name: string) => Promise<void>): void {
    const name = this.account ?? this.name.value.trim();
    if (!name) {
      this.say('escreva seu nome primeiro.');
      this.name.focus();
      return;
    }
    if (!this.account) saveText(NAME_KEY, name);
    this.setBusy(true);
    this.say(progress);
    action(name)
      .then(() => this.say(''))
      .catch((error: Error) => this.say(error.message))
      .finally(() => this.setBusy(false));
  }

  private setBusy(busy: boolean): void {
    for (const control of this.outside.querySelectorAll<HTMLInputElement | HTMLButtonElement>('input, button')) control.disabled = busy;
    if (!busy) this.explain();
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
    this.explain();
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
    find('#room-hint').textContent = room.isHost
      ? 'você escolhe o mapa. a partida roda no seu PC: se você sair, a sala fecha.'
      : 'quem criou a sala escolhe o mapa.';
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
