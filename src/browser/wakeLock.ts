let sentinel: WakeLockSentinel | null = null;

/** Evita a tela apagar no meio do jogo. Sem suporte, não faz nada. */
export async function keepAwake(on: boolean): Promise<void> {
  if (!on) {
    await sentinel?.release();
    sentinel = null;
    return;
  }
  if (!('wakeLock' in navigator) || (sentinel && !sentinel.released)) return;
  sentinel = await navigator.wakeLock.request('screen').catch(() => null);
}
