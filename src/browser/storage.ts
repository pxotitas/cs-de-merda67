const PREFIX = 'shitty-cs:';
/** Nome antigo do jogo: ainda lido pra ninguém perder o que salvou. */
const OLD_PREFIX = 'cs-do-claude:';

/** O navegador pode bloquear o armazenamento. Aí nada fica salvo, e o jogo segue. */
export function loadText(key: string): string | null {
  try {
    return localStorage.getItem(PREFIX + key) ?? localStorage.getItem(OLD_PREFIX + key);
  } catch {
    return null;
  }
}

export function saveText(key: string, value: string): void {
  try {
    localStorage.setItem(PREFIX + key, value);
  } catch {
    // Sem armazenamento, vale só até recarregar.
  }
}
