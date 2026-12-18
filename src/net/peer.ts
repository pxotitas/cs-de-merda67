import Peer, { type DataConnection, type PeerOptions } from 'peerjs';
import { decode, encode } from './codec';
import { randomCode } from './code';
import { iceConfig, measureLink, openStateChannel, type LinkQuality } from './link';

const ID_PREFIX = 'csdc-';
const CONNECT_TIMEOUT = 15000;
const CODE_ATTEMPTS = 5;

export type Channel = 'events' | 'state';

/** Servidor que apresenta os jogadores. Por padrão o público do PeerJS; dá pra trocar no build. */
function serverOptions(): PeerOptions {
  const server = import.meta.env.VITE_PEER_SERVER as string | undefined;
  if (!server) return { config: iceConfig };
  const url = new URL(server);
  return {
    config: iceConfig,
    host: url.hostname,
    port: Number(url.port) || (url.protocol === 'https:' ? 443 : 80),
    path: url.pathname,
    secure: url.protocol === 'https:',
  };
}

export class NetError extends Error {}

function openPeer(id?: string): Promise<Peer> {
  return new Promise((resolve, reject) => {
    const peer = id ? new Peer(id, serverOptions()) : new Peer(serverOptions());
    const timer = setTimeout(() => fail(new NetError('o servidor de salas não respondeu. tente de novo.')), CONNECT_TIMEOUT);
    const fail = (error: Error) => {
      clearTimeout(timer);
      peer.destroy();
      reject(error);
    };
    peer.once('open', () => {
      clearTimeout(timer);
      peer.off('error', fail);
      resolve(peer);
    });
    peer.once('error', fail);
  });
}

/** Um convidado visto pelo host: dois canais que chegam separados. */
export interface Guest {
  send(channel: Channel, data: unknown): void;
  close(): void;
}

export interface HostHandlers {
  onMessage(guest: Guest, channel: Channel, data: unknown): void;
  onLeave(guest: Guest): void;
}

/** Se a rede de alguém engasgar, snapshots novos são descartados em vez de fazer fila. */
const MAX_BUFFER = 8 * 1024;

/** Uma conexão com dois canais: eventos que sempre chegam, e estado que pode se perder. */
class Link {
  private state: RTCDataChannel | null = null;

  constructor(readonly connection: DataConnection, onMessage: (channel: Channel, data: unknown) => void) {
    connection.on('data', (data) => onMessage('events', data));
    const begin = () => {
      this.state = openStateChannel(connection);
      this.state.addEventListener('message', ({ data }) => onMessage('state', decode(data)));
    };
    if (connection.open) begin();
    else connection.once('open', begin);
  }

  send(channel: Channel, data: unknown): void {
    if (!this.connection.open) return;
    if (channel === 'events') void this.connection.send(data);
    else if (this.state?.readyState === 'open' && this.state.bufferedAmount <= MAX_BUFFER) this.state.send(encode(data));
  }
}

export class HostTransport {
  private readonly guests = new Map<string, Guest>();

  private constructor(
    private readonly peer: Peer,
    readonly code: string,
    private readonly handlers: HostHandlers,
  ) {
    peer.on('connection', (connection) => this.accept(connection));
    // Cair do servidor de salas não derruba quem já está jogando, só impede novas entradas.
    peer.on('disconnected', () => {
      if (!peer.destroyed) setTimeout(() => !peer.destroyed && peer.disconnected && peer.reconnect(), 2000);
    });
    peer.on('error', (error) => console.warn('rede:', error.type));
  }

  static async open(handlers: HostHandlers): Promise<HostTransport> {
    for (let attempt = 0; ; attempt++) {
      const code = randomCode();
      try {
        return new HostTransport(await openPeer(ID_PREFIX + code), code, handlers);
      } catch (error) {
        const taken = (error as { type?: string }).type === 'unavailable-id';
        if (taken && attempt < CODE_ATTEMPTS) continue;
        throw error instanceof NetError ? error : new NetError('não deu pra criar a sala. confira a internet.');
      }
    }
  }

  private accept(connection: DataConnection): void {
    const guest: Guest = { send: (channel, data) => link.send(channel, data), close: () => connection.close() };
    const link = new Link(connection, (channel, data) => this.handlers.onMessage(guest, channel, data));
    this.guests.get(connection.peer)?.close();
    this.guests.set(connection.peer, guest);
    const leave = () => {
      if (this.guests.get(connection.peer) !== guest) return;
      this.guests.delete(connection.peer);
      guest.close();
      this.handlers.onLeave(guest);
    };
    connection.on('close', leave);
    connection.on('error', leave);
  }

  close(): void {
    this.peer.destroy();
  }
}

export interface ClientHandlers {
  onMessage(channel: Channel, data: unknown): void;
  onClose(): void;
}

export class ClientTransport {
  private closed = false;

  private constructor(
    private readonly peer: Peer,
    private readonly link: Link,
    handlers: ClientHandlers,
  ) {
    const close = () => {
      if (this.closed) return;
      this.close();
      handlers.onClose();
    };
    link.connection.on('close', close);
    link.connection.on('error', close);
  }

  static async open(code: string, handlers: ClientHandlers): Promise<ClientTransport> {
    const peer = await openPeer().catch((error: unknown) => {
      throw error instanceof NetError ? error : new NetError('sem conexão com o servidor de salas. confira a internet.');
    });
    const connection = peer.connect(ID_PREFIX + code, { reliable: true, serialization: 'json' });
    const link = new Link(connection, (channel, data) => handlers.onMessage(channel, data));
    try {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(
          () => reject(new NetError('achei a sala, mas a conexão direta não fechou. pode ser a rede de um dos dois.')),
          CONNECT_TIMEOUT,
        );
        connection.on('open', () => {
          clearTimeout(timer);
          resolve();
        });
        peer.on('error', (error) => {
          clearTimeout(timer);
          reject(new NetError(error.type === 'peer-unavailable' ? `não existe sala ${code} aberta agora.` : 'a conexão falhou.'));
        });
      });
    } catch (error) {
      peer.destroy();
      throw error;
    }
    return new ClientTransport(peer, link, handlers);
  }

  send(channel: Channel, data: unknown): void {
    this.link.send(channel, data);
  }

  measure(): Promise<LinkQuality | null> {
    return measureLink(this.link.connection.peerConnection).catch(() => null);
  }

  close(): void {
    this.closed = true;
    this.peer.destroy();
  }
}
