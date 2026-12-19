import type Peer from 'peerjs';
import type { DataConnection } from 'peerjs';
import { NetError } from './netError';

export interface Attempt {
  /** Só pelo servidor intermediário: caminho direto que abre e morre não atrapalha. */
  relayOnly: boolean;
  patience: number;
}

/** Cada tentativa começa do zero, com endereços novos. */
export const ATTEMPTS: readonly Attempt[] = [
  { relayOnly: false, patience: 10_000 },
  { relayOnly: false, patience: 12_000 },
  { relayOnly: true, patience: 12_000 },
];

/** Os tipos de endereço que o navegador achou: host é o da própria rede, srflx o da internet, relay o do intermediário. */
export type Addresses = ReadonlySet<string>;

/** Por que não fechou, em português e com o que tentar. */
export function explain(found: Addresses): string {
  if (!found.has('srflx') && !found.has('relay')) {
    return 'sua rede tá bloqueando a conexão do jogo. desliga a vpn se tiver uma, ou tenta por outra rede, tipo o 4g do celular.';
  }
  if (!found.has('relay')) {
    return 'sua rede e a de quem criou a sala não se entenderam, e o servidor que faz a ponte não respondeu. tenta de novo, ou pede pra outra pessoa criar a sala.';
  }
  return 'achei a sala, mas a conexão não fechou. pede pra outra pessoa criar a sala, ou tenta por outra rede.';
}

/** Anota os endereços conforme o navegador acha. */
function watchAddresses(connection: DataConnection): Addresses {
  const found = new Set<string>();
  connection.peerConnection?.addEventListener('icecandidate', ({ candidate }) => {
    if (candidate?.type) found.add(candidate.type);
  });
  return found;
}

export class RoomMissing extends NetError {}

/** Espera o canal abrir. Falha na hora se o navegador desistir, em vez de gastar a paciência toda. */
export function waitOpen(peer: Peer, connection: DataConnection, code: string, patience: number): Promise<void> {
  const found = watchAddresses(connection);
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => finish(new NetError(explain(found))), patience);
    const finish = (error?: Error) => {
      clearTimeout(timer);
      peer.off('error', onPeerError);
      if (error) reject(error);
      else resolve();
    };
    // Soluço do servidor de salas não importa: os endereços já trocados continuam valendo.
    const onPeerError = ({ type }: { type: string }) => {
      if (type === 'peer-unavailable') finish(new RoomMissing(`não existe sala ${code} aberta agora.`));
    };
    peer.on('error', onPeerError);
    connection.once('open', () => finish());
    connection.once('error', () => finish(new NetError(explain(found))));
    connection.once('close', () => finish(new NetError(explain(found))));
  });
}

const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
/** Quem criou pode estar voltando pro servidor de salas neste instante. */
const ROOM_GRACE = 2500;

/** Tenta até conectar. onRetry avisa qual tentativa vai começar. */
export async function dial<T>(connect: (attempt: Attempt) => Promise<T>, onRetry: (number: number) => void, rest = ROOM_GRACE): Promise<T> {
  let missed = false;
  for (let i = 0; ; i++) {
    try {
      return await connect(ATTEMPTS[i]);
    } catch (error) {
      const gone = error instanceof RoomMissing;
      if (i === ATTEMPTS.length - 1 || (gone && missed)) throw error;
      missed ||= gone;
      if (gone) await pause(rest);
      onRetry(i + 2);
    }
  }
}
