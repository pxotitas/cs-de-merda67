import { util, type DataConnection } from 'peerjs';

/** Canal combinado dos dois lados, então não precisa de outra conexão só pra ele. */
const STATE_CHANNEL = 100;
/** Mais um endereço pra descobrir o caminho direto. Quanto mais gente conecta direto, menos ping. */
const EXTRA_STUN = { urls: 'stun:stun.cloudflare.com:3478' };

/** O intermediário do PeerJS também por TCP: tem rede que bloqueia UDP. */
const RELAY_BY_TCP = util.defaultConfig.iceServers.flatMap((server) => {
  const urls = [server.urls].flat().filter((url) => url.startsWith('turn:'));
  return urls.length > 0 ? [{ ...server, urls: urls.map((url) => `${url}?transport=tcp`) }] : [];
});

export const iceConfig = { ...util.defaultConfig, iceServers: [...util.defaultConfig.iceServers, EXTRA_STUN, ...RELAY_BY_TCP] };

/** O estado da partida envelhece rápido: pacote perdido não é reenviado, o próximo já traz tudo. */
export function openStateChannel(connection: DataConnection): RTCDataChannel {
  const channel = connection.peerConnection.createDataChannel('state', { negotiated: true, id: STATE_CHANNEL, ordered: false, maxRetransmits: 0 });
  channel.binaryType = 'arraybuffer';
  return channel;
}

export interface LinkQuality {
  /** Ida e volta na rede, em milissegundos. */
  ping: number;
  /** Passa por um servidor intermediário, porque a conexão direta não fechou. */
  relayed: boolean;
}

interface CandidatePair {
  type: 'candidate-pair';
  nominated?: boolean;
  state: string;
  currentRoundTripTime?: number;
  localCandidateId: string;
  remoteCandidateId: string;
}

export async function measureLink(connection: RTCPeerConnection): Promise<LinkQuality | null> {
  const report = await connection.getStats();
  let pair: CandidatePair | null = null;
  report.forEach((entry: CandidatePair) => {
    if (entry.type === 'candidate-pair' && entry.nominated && entry.state === 'succeeded') pair = entry;
  });
  const chosen = pair as CandidatePair | null;
  if (chosen?.currentRoundTripTime === undefined) return null;
  const isRelay = (id: string) => (report.get(id) as { candidateType?: string } | undefined)?.candidateType === 'relay';
  return { ping: Math.round(chosen.currentRoundTripTime * 1000), relayed: isRelay(chosen.localCandidateId) || isRelay(chosen.remoteCandidateId) };
}
