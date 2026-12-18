const RETRIES = 4;
const RETRY_MS = 450;

let rawInput = true;

export function isMouseLocked(canvas: HTMLElement): boolean {
  return document.pointerLockElement === canvas;
}

/** Prefere o mouse sem aceleração do sistema, e lembra quando o navegador não tem isso. */
async function request(canvas: HTMLElement): Promise<void> {
  if (rawInput) {
    try {
      await canvas.requestPointerLock({ unadjustedMovement: true });
      return;
    } catch (error) {
      if (!(error instanceof DOMException) || error.name !== 'NotSupportedError') throw error;
      rawInput = false;
    }
  }
  await canvas.requestPointerLock();
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * Trava o mouse, insistindo um pouco: logo depois de um Esc o navegador recusa por ~1 s.
 * Precisa vir antes do pedido de tela cheia, que gasta a permissão dada pelo clique.
 */
export async function lockMouse(canvas: HTMLElement): Promise<boolean> {
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    if (attempt > 0) await wait(RETRY_MS);
    await request(canvas).catch(() => undefined);
    if (isMouseLocked(canvas)) return true;
  }
  return false;
}
