import { loadText, saveText } from '../browser/storage';

const KEY = 'keys';

/** Tudo que dá pra trocar de tecla, na ordem em que aparece na tela. */
export const ACTIONS = {
  forward: ['andar pra frente', ['KeyW']],
  back: ['andar pra trás', ['KeyS']],
  left: ['andar pra esquerda', ['KeyA']],
  right: ['andar pra direita', ['KeyD']],
  jump: ['pular', ['Space', 'wheel']],
  crouch: ['agachar', ['KeyC']],
  sprint: ['correr (liga e desliga)', ['ControlLeft', 'KeyX']],
  walk: ['andar em silêncio', ['ShiftLeft']],
  fire: ['atirar', ['mouse0']],
  aim: ['mirar', ['mouse2']],
  reload: ['recarregar', ['KeyR']],
  use: ['usar: plantar, desarmar, sentar, dirigir e chamar peixe', ['KeyE']],
  slot1: ['lugar 1 da barra', ['Digit1']],
  slot2: ['lugar 2 da barra', ['Digit2']],
  slot3: ['lugar 3 da barra', ['Digit3']],
  slot4: ['lugar 4 da barra', ['Digit4']],
  slot5: ['lugar 5 da barra', ['Digit5']],
  grenade: ['granada, esteja onde estiver', ['KeyG']],
  gadget: ['bugiganga, esteja onde estiver', ['KeyF']],
  lastWeapon: ['arma anterior', ['KeyQ']],
  arsenal: ['arsenal, ou a loja no casual', ['KeyB']],
  drop: ['largar a arma (na faca, larga a bombona)', ['KeyZ']],
  camera: ['trocar a câmera', ['AltLeft']],
  scoreboard: ['placar', ['Tab']],
  chat: ['conversar com todos', ['Enter', 'KeyT']],
  teamChat: ['conversar só com o time', ['KeyY']],
} as const satisfies Record<string, readonly [label: string, keys: readonly string[]]>;

export type Action = keyof typeof ACTIONS;
export type Bindings = Record<Action, readonly string[]>;
export const ACTION_NAMES = Object.keys(ACTIONS) as Action[];
const MAX_KEYS = 2;
/** O navegador ou o próprio jogo já usam estas. */
const RESERVED = new Set(['Escape', 'F5', 'F11', 'F12', 'F3', 'MetaLeft', 'MetaRight']);

export function defaultBindings(): Bindings {
  return Object.fromEntries(ACTION_NAMES.map((action) => [action, ACTIONS[action][1]])) as unknown as Bindings;
}

export function cleanBindings(data: unknown): Bindings {
  const saved = (typeof data === 'object' && data !== null ? data : {}) as Record<string, unknown>;
  const bindings = defaultBindings();
  for (const action of ACTION_NAMES) {
    const keys = saved[action];
    if (Array.isArray(keys) && keys.every((key) => typeof key === 'string' && !RESERVED.has(key))) bindings[action] = keys.slice(0, MAX_KEYS);
  }
  return bindings;
}

export function loadBindings(): Bindings {
  try {
    return cleanBindings(JSON.parse(loadText(KEY) ?? '{}'));
  } catch {
    return defaultBindings();
  }
}

export function saveBindings(bindings: Bindings): void {
  saveText(KEY, JSON.stringify(bindings));
}

/** Põe a tecla na ação e tira de quem a usava. A tecla nova entra na frente. Devolve null se ela não pode ser usada. */
export function rebind(bindings: Bindings, action: Action, key: string): Bindings | null {
  if (RESERVED.has(key)) return null;
  const next = { ...bindings };
  for (const other of ACTION_NAMES) next[other] = next[other].filter((used) => used !== key);
  next[action] = [key, ...next[action]].slice(0, MAX_KEYS);
  return next;
}

const NAMES: Record<string, string> = {
  Space: 'espaço', wheel: 'roda', mouse0: 'clique', mouse1: 'botão do meio', mouse2: 'botão direito', mouse3: 'botão lateral 1', mouse4: 'botão lateral 2',
  ControlLeft: 'ctrl', ControlRight: 'ctrl direito', ShiftLeft: 'shift', ShiftRight: 'shift direito', AltLeft: 'alt', AltRight: 'alt gr',
  Tab: 'tab', Enter: 'enter', Backspace: 'apagar', CapsLock: 'caps', ArrowUp: 'seta cima', ArrowDown: 'seta baixo', ArrowLeft: 'seta esquerda', ArrowRight: 'seta direita',
};

export function keyName(code: string): string {
  return NAMES[code] ?? code.replace(/^(Key|Digit)/, '').replace(/^Numpad/, 'num ').toUpperCase();
}
