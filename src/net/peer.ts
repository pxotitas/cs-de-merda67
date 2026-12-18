import Peer, { type DataConnection, type PeerOptions } from 'peerjs';
import { randomCode } from './code';

const ID_PREFIX = 'csdc-';
const CONNECT_TIMEOUT = 15000;
const CODE_ATTEMPTS = 5;

export type Channel = 'events' | 'state';

/** Servidor que apresenta os jogadores. Por padrão o público do PeerJS; dá pra trocar no build. */
function serverOptions(): PeerOptions {
  const server = import.meta.env.VITE_PEER_SERVER as string | undefined;
  if (!server) return {};
  const url = new URL(server);
  return {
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
const MAX_BUFFER = 64 * 1024;

function sendOn(connection: DataConnection | undefined, channel: Channel, data: unknown): void {
  if (!connection?.open) return;
  if (channel === 'state' && (connection.dataChannel?.bufferedAmount ?? 0) > MAX_BUFFER) return;
  void connection.send(data);
}

export class HostTransport {
  private readonly guests = new Map<string, { guest: Guest; channels: Partial<Record<Channel, DataConnection>> }>();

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
    const channel: Channel = connection.label === 'state' ? 'state' : 'events';
    let entry = this.guests.get(connection.peer);
    if (!entry) {
      const channels: Partial<Record<Channel, DataConnection>> = {};
      const guest: Guest = {
        send: (name, data) => sendOn(channels[name], name, data),
        close: () => {
          channels.events?.close();
          channels.state?.close();
        },
      };
      entry = { guest, channels };
      this.guests.set(connection.peer, entry);
    }
    const { guest, channels } = entry;
    channels[channel] = connection;
    connection.on('data', (data) => this.handlers.onMessage(guest, channel, data));
    const leave = () => {
      if (!this.guests.delete(connection.peer)) return;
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
    private readonly channels: Record<Channel, DataConnection>,
    handlers: ClientHandlers,
  ) {
    const close = () => {
      if (this.closed) return;
      this.close();
      handlers.onClose();
    };
    for (const channel of ['events', 'state'] as const) {
      channels[channel].on('data', (data) => handlers.onMessage(channel, data));
      channels[channel].on('close', close);
      channels[channel].on('error', close);
    }
  }

  static async open(code: string, handlers: ClientHandlers): Promise<ClientTransport> {
    const peer = await openPeer().catch((error: unknown) => {
      throw error instanceof NetError ? error : new NetError('sem conexão com o servidor de salas. confira a internet.');
    });
    const connect = (label: Channel) =>
      peer.connect(ID_PREFIX + code, { label, reliable: label === 'events', serialization: 'json' });
    const channels = { events: connect('events'), state: connect('state') };
    try {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(
          () => reject(new NetError('achei a sala, mas a conexão direta não fechou. pode ser a rede de um dos dois.')),
          CONNECT_TIMEOUT,
        );
        const ready = () => {
          if (!channels.events.open || !channels.state.open) return;
          clearTimeout(timer);
          resolve();
        };
        channels.events.on('open', ready);
        channels.state.on('open', ready);
        peer.on('error', (error) => {
          clearTimeout(timer);
          reject(new NetError(error.type === 'peer-unavailable' ? `não existe sala ${code} aberta agora.` : 'a conexão falhou.'));
        });
      });
    } catch (error) {
      peer.destroy();
      throw error;
    }
    return new ClientTransport(peer, channels, handlers);
  }

  send(channel: Channel, data: unknown): void {
    sendOn(this.channels[channel], channel, data);
  }

  close(): void {
    this.closed = true;
    this.peer.destroy();
  }
}
