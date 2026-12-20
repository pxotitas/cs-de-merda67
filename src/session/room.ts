import type { KillEvent } from '../combat/events';
import { findMap, mapsFor } from '../map';
import type { GameMap } from '../map/types';
import { ATTEMPTS } from '../net/dial';
import { NetError } from '../net/netError';
import { ClientTransport, HostTransport, type Guest } from '../net/peer';
import {
  cleanChat,
  cleanName,
  PROTOCOL_VERSION,
  readCommands,
  readHello,
  readHostEvent,
  readSnapshot,
  readTrade,
  type ClientEvent,
  type HostEvent,
  type Member,
} from '../net/protocol';
import { cleanCharacter } from '../sim/characters';
import { cleanLoadout } from '../sim/weapons';
import { ClientSession } from './clientSession';
import { HostSession } from './hostSession';
import type { MatchRules } from './match';
import type { LocalInput, Session, SessionHooks } from './session';
import { newSeed } from './solo';

const MEMBERS_EVERY_MS = 2000;
const REFUSALS = {
  full: 'a sala está cheia.',
  friends: 'essa sala é só pra amigos de quem criou. entre na sua conta e peça amizade.',
  version: 'a sala usa outra versão do jogo. recarregue a página, vocês dois.',
  kicked: 'o host te tirou da sala.',
};
const SILENCE_MS = 8000;
const SWITCH_MS = 1000;
/** Mensagens de estado aceitas por segundo, por convidado. O normal são 60. */
const MAX_STATE_RATE = 150;
/** Conversa: até tantas mensagens a cada tanto tempo, por pessoa. */
const CHAT_BURST = 5;
const CHAT_WINDOW_MS = 6000;

export interface Identity {
  name: string;
  character: number;
  /** Prova de conta, pra quem entra logado. */
  ticket?: string | null;
}

const identityOf = ({ name, character, ticket = null }: Identity) => ({
  name: cleanName(name),
  character: cleanCharacter(character),
  ticket,
});

/** Quem pode entrar, e onde a sala aparece. */
export interface Gate {
  /** Só entra quem o servidor de contas liberou. */
  membersOnly: boolean;
  /** Troca o bilhete pelo nome da conta, ou null se ele não vale. */
  verify(ticket: string): Promise<string | null>;
  open(describe: () => { code: string; map: string; players: number }): void;
  /** Mudou o mapa ou a quantidade de gente. */
  changed(): void;
  close(): void;
}

export interface RoomEvents {
  /** Começou ou trocou a partida: hora de montar o mapa. */
  onSession(session: Session): void;
  onMembers(members: readonly Member[]): void;
  onChat(from: number, text: string, team: boolean): void;
  /** Entrando: o que está acontecendo, pra quem espera. */
  onProgress(text: string): void;
  /** A sala acabou sem o jogador pedir. */
  onEnd(reason: string): void;
}

export interface Room {
  readonly code: string;
  /** A conexão com o host passa por um servidor intermediário, e por isso o ping sobe. */
  readonly relayed: boolean;
  readonly isHost: boolean;
  readonly session: Session;
  changeMap(map: GameMap): void;
  /** Troca o modo e o mapa, e recomeça com todo mundo dentro. */
  restart(map: GameMap, rules: MatchRules): void;
  switchTeam(): void;
  say(text: string, team: boolean): void;
  kick(id: number): void;
  close(): void;
}

class HostRoom implements Room {
  readonly isHost = true;
  readonly relayed = false;
  session: HostSession;
  private transport!: HostTransport;
  /** Já mandaram oi e esperam a resposta do servidor de contas. */
  private readonly waiting = new Set<Guest>();
  private readonly ids = new Map<Guest, { id: number; heardAt: number; switchedAt: number; second: number; received: number; said: number[] }>();
  private readonly timer = setInterval(() => this.housekeeping(), MEMBERS_EVERY_MS);

  constructor(
    map: GameMap,
    private rules: MatchRules,
    private readonly self: Required<Identity>,
    private readonly local: LocalInput,
    private readonly hooks: SessionHooks,
    private readonly events: RoomEvents,
    private readonly gate: Gate,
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
    this.gate.open(() => ({ code: this.code, map: this.session.map.id, players: this.session.members.length }));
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
      // Espera o tick acabar: trocar a partida no meio dele deixaria metade de cada uma.
      onMatchOver: () => queueMicrotask(() => this.changeMap(this.nextMap())),
    }, false, this.rules);
  }

  private nextMap(): GameMap {
    const { maps } = this.rules;
    const others = mapsFor(this.rules.mode).filter(({ id }) => id !== this.session.map.id && (this.rules.mode === 'kart' || maps.length === 0 || maps.includes(id)));
    if (others.length === 0) return this.session.map;
    return others[Math.floor(Math.random() * others.length)];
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
      void this.greet(guest, data);
      return;
    }
    const event = data as Partial<ClientEvent> | null;
    if (event?.type === 'loadout') {
      this.session.setLoadout(entry.id, cleanLoadout(event.loadout));
      return;
    }
    if (event?.type === 'trade') {
      const trade = readTrade(event);
      if (trade) this.session.tradeFor(entry.id, trade.deal, trade.item);
      return;
    }
    if (event?.type === 'character') {
      this.session.setCharacter(entry.id, cleanCharacter(event.character));
      this.shareMembers();
      return;
    }
    if (event?.type === 'chat') {
      const now = Date.now();
      entry.said = entry.said.filter((at) => now - at < CHAT_WINDOW_MS);
      const text = cleanChat(event.text);
      if (!text || entry.said.length >= CHAT_BURST) return;
      entry.said.push(now);
      this.spread(entry.id, text, event.team === true);
      return;
    }
    if (event?.type !== 'team' || Date.now() - entry.switchedAt < SWITCH_MS) return;
    entry.switchedAt = Date.now();
    this.session.switchTeam(entry.id);
    this.shareMembers();
  }

  /** Mensagem de time só sai pra quem é do time, senão bastava olhar a rede pra ler. */
  private spread(from: number, text: string, team: boolean): void {
    const teamOf = (id: number) => this.session.members.find((member) => member.id === id)?.team;
    const reads = (id: number) => !team || teamOf(id) === teamOf(from);
    for (const [guest, { id }] of this.ids) if (reads(id)) this.tell(guest, { type: 'chat', from, text, team });
    if (reads(this.session.selfId)) this.events.onChat(from, text, team);
  }

  say(text: string, team: boolean): void {
    const clean = cleanChat(text);
    if (clean) this.spread(this.session.selfId, clean, team);
  }

  private async greet(guest: Guest, data: unknown): Promise<void> {
    const hello = readHello(data);
    if (!hello || this.waiting.has(guest)) return;
    this.waiting.add(guest);
    const account = hello.ticket && hello.version === PROTOCOL_VERSION ? await this.gate.verify(hello.ticket) : null;
    // Pode ter desistido enquanto o servidor respondia.
    if (!this.waiting.delete(guest)) return;
    const refusal =
      hello.version !== PROTOCOL_VERSION ? 'version' : this.session.isFull ? 'full' : this.gate.membersOnly && !account ? 'friends' : null;
    if (refusal) {
      this.tell(guest, { type: 'reject', reason: refusal });
      setTimeout(() => guest.close(), 1000);
      return;
    }
    const { id } = this.session.addMember(account ?? hello.name, hello.character, account !== null);
    this.ids.set(guest, { id, heardAt: Date.now(), switchedAt: 0, second: 0, received: 0, said: [] });
    const { epoch, map, seed, members } = this.session;
    this.tell(guest, { type: 'welcome', id, epoch, map: map.id, seed, members });
    this.shareMembers();
    this.gate.changed();
  }

  private receive(guest: Guest, data: unknown): void {
    const entry = this.ids.get(guest);
    const message = entry && readCommands(data);
    if (!message) return;
    const second = Math.floor(Date.now() / 1000);
    entry.received = second === entry.second ? entry.received + 1 : 1;
    entry.second = second;
    if (entry.received > MAX_STATE_RATE) return;
    entry.heardAt = Date.now();
    if (message.epoch === this.session.epoch) {
      this.session.receive(entry.id, message.commands, message.ping, message.seen);
    }
  }

  private drop(guest: Guest): void {
    this.waiting.delete(guest);
    const entry = this.ids.get(guest);
    if (!entry) return;
    this.ids.delete(guest);
    this.session.removeMember(entry.id);
    this.shareMembers();
    this.gate.changed();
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

  restart(map: GameMap, rules: MatchRules): void {
    this.rules = rules;
    this.changeMap(map);
  }

  changeMap(map: GameMap): void {
    if (!mapsFor(this.rules.mode).includes(map)) this.rules = { ...this.rules, mode: map.track ? 'kart' : 'mata-mata' };
    const next = this.createSession(map);
    next.adopt(this.session);
    this.session = next;
    const { epoch, seed } = next;
    for (const guest of this.ids.keys()) this.tell(guest, { type: 'map', epoch, map: map.id, seed });
    this.events.onSession(next);
    this.shareMembers();
    this.gate.changed();
  }

  close(): void {
    clearInterval(this.timer);
    this.gate.close();
    this.transport?.close();
  }
}

class ClientRoom implements Room {
  readonly isHost = false;
  relayed = false;
  session!: ClientSession;
  private transport!: ClientTransport;
  private heardAt = Date.now();
  private timer: ReturnType<typeof setInterval> | undefined;
  private id = -1;
  private members: Member[] = [];

  constructor(
    readonly code: string,
    private readonly self: Required<Identity>,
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
        const event = readHostEvent(data);
        if (!event) return;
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
          case 'chat':
            this.events.onChat(event.from, event.text, event.team);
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
    }, (number) => this.events.onProgress(`a conexão não fechou de primeira. tentativa ${number} de ${ATTEMPTS.length}`));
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
      else void this.measure();
    }, 1000);
    this.events.onMembers(this.members);
  }

  private async measure(): Promise<void> {
    const quality = await this.transport.measure();
    if (!quality) return;
    this.session.ping = Math.max(1, quality.ping);
    this.relayed = quality.relayed;
  }

  private start(map: string, seed: number, epoch: number): void {
    const { members, local, hooks, transport } = this;
    const ping = this.session?.ping ?? 0;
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
    this.session.ping = ping;
    this.events.onSession(this.session);
  }

  private end(reason: string): void {
    this.close();
    this.events.onEnd(reason);
  }

  changeMap(): void {}

  restart(): void {}

  kick(): void {}

  say(text: string, team: boolean): void {
    this.transport.send('events', { type: 'chat', text, team });
  }

  switchTeam(): void {
    this.transport.send('events', { type: 'team' });
  }

  close(): void {
    clearInterval(this.timer);
    this.transport?.close();
  }
}

export async function hostRoom(map: GameMap, rules: MatchRules, self: Identity, local: LocalInput, hooks: SessionHooks, events: RoomEvents, gate: Gate): Promise<Room> {
  const room = new HostRoom(map, rules, identityOf(self), local, hooks, events, gate);
  await room.open();
  return room;
}

export async function joinRoom(code: string, self: Identity, local: LocalInput, hooks: SessionHooks, events: RoomEvents): Promise<Room> {
  const room = new ClientRoom(code, identityOf(self), local, hooks, events);
  await room.open();
  return room;
}
