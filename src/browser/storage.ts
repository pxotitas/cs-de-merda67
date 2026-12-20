const PREFIX = 'goat:';
/** Nomes antigos do jogo: ainda lidos pra ninguém perder o que salvou. */
const OLD_PREFIXES = ['shitty-fps:', 'shitty-cs:', 'cs-do-claude:'];

/** O navegador pode bloquear o armazenamento. Aí nada fica salvo, e o jogo segue. */
export function loadText(key: string): string | null {
  try {
    for (const prefix of [PREFIX, ...OLD_PREFIXES]) {
      const value = localStorage.getItem(prefix + key);
      if (value !== null) return value;
    }
  } catch {
    // Mesmo caso de cima.
  }
  return null;
}

type Listener = (key: string) => void;
let listener: Listener = () => {};

/** Avisa quando algo é salvo, pra conta guardar também. */
export function onSave(next: Listener): void {
  listener = next;
}

export function saveText(key: string, value: string): void {
  try {
    localStorage.setItem(PREFIX + key, value);
  } catch {
    // Sem armazenamento, vale só até recarregar.
  }
  listener(key);
}
