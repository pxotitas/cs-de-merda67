import { describe, expect, it } from 'vitest';
import { ATTEMPTS, dial, explain, RoomMissing } from '../src/net/dial';
import { iceConfig } from '../src/net/link';
import { NetError } from '../src/net/netError';

describe('entrar numa sala', () => {
  /** Uma rede de mentira: cada item é o erro daquela tentativa, ou null se conecta. */
  async function call(results: (Error | null)[]) {
    const tried: boolean[] = [];
    const warned: number[] = [];
    const outcome = await dial(async ({ relayOnly }) => {
      const error = results[tried.length];
      tried.push(relayOnly);
      if (error) throw error;
      return 'dentro';
    }, (number) => warned.push(number), 0).catch((error: Error) => error.message);
    return { outcome, tried, warned };
  }
  const closed = new NetError('não fechou');

  it('de primeira, sem avisar nada', async () => {
    expect(await call([null])).toEqual({ outcome: 'dentro', tried: [false], warned: [] });
  });

  it('tenta de novo, e por último só pelo intermediário', async () => {
    expect(await call([closed, closed, null])).toEqual({ outcome: 'dentro', tried: [false, false, true], warned: [2, 3] });
    expect((await call([closed, closed, closed])).outcome).toBe('não fechou');
    expect(ATTEMPTS.at(-1)!.relayOnly).toBe(true);
  });

  it('sala que não existe: confere mais uma vez e desiste', async () => {
    const missing = new RoomMissing('não existe');
    expect((await call([missing, missing, null])).tried).toHaveLength(2);
    expect((await call([missing, null])).outcome).toBe('dentro');
  });

  it('diz o motivo conforme os endereços que a rede deixou achar', () => {
    const reasons = [['host'], ['host', 'srflx'], ['host', 'srflx', 'relay']].map((types) => explain(new Set(types)));
    expect(new Set(reasons).size).toBe(3);
    expect(reasons[0]).toContain('bloqueando');
  });

  it('o intermediário também atende por tcp', () => {
    const urls = iceConfig.iceServers.flatMap((server) => [server.urls].flat());
    expect(urls.filter((url) => url.startsWith('turn:') && url.endsWith('?transport=tcp'))).toHaveLength(2);
  });
});
