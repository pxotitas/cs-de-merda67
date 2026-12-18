import type { KillEvent } from '../combat/events';
import { findMap } from '../map';
import type { GameMap } from '../map/types';
import { ClientTransport, HostTransport, NetError, type Guest } from '../net/peer';
import {
  cleanName,
  PROTOCOL_VERSION,
  readCommands,
  readHello,
  readSnapshot,
  type ClientEvent,
  type HostEvent,
  type Member,
} from '../net/protocol';
import { cleanCharacter } from '../sim/characters';
import { cleanLoadout } from '../sim/weapons';
import { ClientSession } from './clientSession';
import { HostSession } from './hostSession';
import type { LocalInput, Session, SessionHooks } from './session';
import { newSeed } from './solo';

const MEMBERS_EVERY_MS = 2000;
const REFUSALS = {
  full: 'a sala está cheia.',
  version: 'a sala usa outra versão do jogo. recarregue a página, vocês dois.',
  kicked: 'o host te tirou da sala.',
};
const SILENCE_MS = 8000;
const SWITCH_MS = 1000;

export interface Identity {
  name: string;
  character: number;
}

const identityOf = ({ name, character }: Identity): Identity => ({ name: cleanName(name), character: cleanCharacter(character) });

export interface RoomEvents {
  /** Começou ou trocou a partida: hora de montar o mapa. */
  onSession(session: Session): void;
  onMembers(members: readonly Member[]): void;
  /** A sala acabou sem o jogador pedir. */
  onEnd(reason: string): void;
}

export interface Room {
  readonly code: string;
  readonly isHost: boolean;
  readonly session: Session;
  changeMap(map: GameMap): void;
  switchTeam(): void;
  kick(id: number): void;
  close(): void;
}

class HostRoom implements Room {
  readonly isHost = true;
  session: HostSession;
  private transport!: HostTransport;
  private readonly ids = new Map<Guest, { id: number; heardAt: number; switchedAt: number }>();
  private readonly timer = setInterval(() => this.housekeeping(), MEMBERS_EVERY_MS);

  constructor(
    map: GameMap,
    private readonly self: Identity,
    private readonly local: LocalInput,
    private readonly hooks: SessionHooks,
    private readonly events: RoomEvents,
  ) {
    this.session = this.createSession(map);
  }

  get code(): string {
    return this.transport.code;
  }

  async open(): Promise<void> {
    this.transport = await HostTransport.open({
      onMessage: (guest, channel, data) => {
        if (channel === 'events') this.listen(guest, data);
        else this.receive(guest, data);
      },
      onLeave: (guest) => this.drop(guest),
    }).catch((error: unknown) => {
      clearInterval(this.timer);
      throw error;
    });
    this.events.onSession(this.session);
    this.events.onMembers(this.session.members);
  }

  private createSession(map: GameMap): HostSession {
    return new HostSession(map, newSeed(), this.self, this.local, this.hooks, {
      onSnapshot: (forMember) => {
        for (const [guest, { id }] of this.ids) {
          const snapshot = forMember(id);
          if (snapshot) guest.send('state', snapshot);
        }
      },
      onKill: (kill) => this.announce(kill),
    });
  }

  private announce(kill: KillEvent): void {
    for (const guest of this.ids.keys()) this.tell(guest, { type: 'kill', ...kill });
    this.shareMembers();
  }

  private tell(guest: Guest, event: HostEvent): void {
    guest.send('events', event);
  }

  private listen(guest: Guest, data: unknown): void {
    const entry = this.ids.get(guest);
    if (!entry) {
      this.greet(guest, data);
      return;
    }
    const event = data as Partial<ClientEvent> | null;
    if (event?.type === 'loadout') {
      this.session.setLoadout(entry.id, cleanLoadout(event.loadout));
      return;
    }
    if (event?.type === 'character') {
      this.session.setCharacter(entry.id, cleanCharacter(event.character));
      this.shareMembers();
      return;
    }
    if (event?.type !== 'team' || Date.now() - entry.switchedAt < SWITCH_MS) return;
    entry.switchedAt = Date.now();
    this.session.switchTeam(entry.id);
    this.shareMembers();
  }

  private greet(guest: Guest, data: unknown): void {
    const hello = readHello(data);
    if (!hello) return;
    const refusal = hello.version !== PROTOCOL_VERSION ? 'version' : this.session.isFull ? 'full' : null;
    if (refusal) {
      this.tell(guest, { type: 'reject', reason: refusal });
      setTimeout(() => guest.close(), 1000);
      return;
    }
    const { id } = this.session.addMember(hello.name, hello.character);
    this.ids.set(guest, { id, heardAt: Date.now(), switchedAt: 0 });
    const { epoch, map, seed, members } = this.session;
    this.tell(guest, { type: 'welcome', id, epoch, map: map.id, seed, members });
    this.shareMembers();
  }

  private receive(guest: Guest, data: unknown): void {
    const entry = this.ids.get(guest);
    const message = entry && readCommands(data);
    if (!message) return;
    entry.heardAt = Date.now();
    if (message.epoch === this.session.epoch) {
      this.session.receive(entry.id, message.commands, message.ping, message.seen);
    }
  }

  private drop(guest: Guest): void {
    const entry = this.ids.get(guest);
    if (!entry) return;
    this.ids.delete(guest);
    this.session.removeMember(entry.id);
    this.shareMembers();
  }

  private shareMembers(): void {
    const { members } = this.session;
    for (const guest of this.ids.keys()) this.tell(guest, { type: 'members', members });
    this.events.onMembers(members);
  }

  /** Tira quem parou de responder e atualiza o ping de todo mundo. */
  private housekeeping(): void {
    for (const [guest, { id, heardAt }] of this.ids) {
      const playing = this.session.members.find((m) => m.id === id)?.playing;
      if (playing && Date.now() - heardAt > SILENCE_MS) {
        this.drop(guest);
        guest.close();
      }
    }
    this.shareMembers();
  }

  kick(id: number): void {
    const guest = [...this.ids].find(([, entry]) => entry.id === id)?.[0];
    if (!guest) return;
    this.tell(guest, { type: 'reject', reason: 'kicked' });
    this.drop(guest);
    setTimeout(() => guest.close(), 1000);
  }

  switchTeam(): void {
    this.session.switchTeam(this.session.selfId);
    this.shareMembers();
  }

  changeMap(map: GameMap): void {
    const next = this.createSession(map);
    next.adopt(this.session);
    this.session = next;
    const { epoch, seed } = next;
    for (const guest of this.ids.keys()) this.tell(guest, { type: 'map', epoch, map: map.id, seed });
    this.events.onSession(next);
    this.shareMembers();
  }

  close(): void {
    clearInterval(this.timer);
    this.transport?.close();
  }
}

class ClientRoom implements Room {
  readonly isHost = false;
  session!: ClientSession;
  private transport!: ClientTransport;
  private heardAt = Date.now();
  private timer: ReturnType<typeof setInterval> | undefined;
  private id = -1;
  private members: Member[] = [];

  constructor(
    readonly code: string,
    private readonly self: Identity,
    private readonly local: LocalInput,
    private readonly hooks: SessionHooks,
    private readonly events: RoomEvents,
  ) {}

  async open(): Promise<void> {
    let welcomed: () => void;
    let refused: (error: Error) => void;
    const welcome = new Promise<void>((resolve, reject) => {
      welcomed = resolve;
      refused = reject;
    });
    this.transport = await ClientTransport.open(this.code, {
      onMessage: (channel, data) => {
        this.heardAt = Date.now();
        if (channel === 'state') {
          const snapshot = readSnapshot(data);
          if (snapshot) this.session?.receive(snapshot);
          return;
        }
        const event = data as HostEvent;
        switch (event.type) {
          case 'welcome':
            this.id = event.id;
            this.members = event.members;
            this.start(event.map, event.seed, event.epoch);
            welcomed();
            break;
          case 'reject':
            if (this.id < 0) refused(new NetError(REFUSALS[event.reason]));
            else this.end(REFUSALS[event.reason]);
            break;
          case 'map':
            this.start(event.map, event.seed, event.epoch);
            break;
          case 'kill':
            this.hooks.onKill(event);
            break;
          case 'members':
            this.members = event.members;
            if (this.session) this.session.members = event.members;
            this.events.onMembers(event.members);
        }
      },
      onClose: () => {
        if (this.id < 0) refused(new NetError('a sala fechou.'));
        else this.end('o host saiu, então a sala fechou.');
      },
    });
    const timeout = setTimeout(() => refused(new NetError('a sala não respondeu.')), SILENCE_MS);
    this.transport.send('events', { type: 'hello', version: PROTOCOL_VERSION, ...this.self });
    try {
      await welcome;
    } catch (error) {
      this.transport.close();
      throw error;
    } finally {
      clearTimeout(timeout);
    }
    this.timer = setInterval(() => {
      if (Date.now() - this.heardAt > SILENCE_MS) this.end('a conexão com o host caiu.');
    }, 1000);
    this.events.onMembers(this.members);
  }

  private start(map: string, seed: number, epoch: number): void {
    const { members, local, hooks, transport } = this;
    this.session = new ClientSession(
      findMap(map),
      seed,
      epoch,
      this.id,
      members,
      local,
      hooks,
      (message) => transport.send('state', message),
      (event) => transport.send('events', event),
    );
    this.events.onSession(this.session);
  }

  private end(reason: string): void {
    this.close();
    this.events.onEnd(reason);
  }

  changeMap(): void {}

  kick(): void {}

  switchTeam(): void {
    this.transport.send('events', { type: 'team' });
  }

  close(): void {
    clearInterval(this.timer);
    this.transport?.close();
  }
}

export async function hostRoom(map: GameMap, self: Identity, local: LocalInput, hooks: SessionHooks, events: RoomEvents): Promise<Room> {
  const room = new HostRoom(map, identityOf(self), local, hooks, events);
  await room.open();
  return room;
}

export async function joinRoom(code: string, self: Identity, local: LocalInput, hooks: SessionHooks, events: RoomEvents): Promise<Room> {
  const room = new ClientRoom(code, identityOf(self), local, hooks, events);
  await room.open();
  return room;
}
