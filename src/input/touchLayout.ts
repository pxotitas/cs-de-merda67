import { loadText, saveText } from '../browser/storage';
import type { Action } from './bindings';

export const TOUCH_KEY = 'touch';

/** Distância do canto de baixo à direita até o centro do botão, e o lado dele, em pixels. */
interface Place {
  right: number;
  bottom: number;
  side: number;
}

export const TOUCH_BUTTONS = {
  fire: { right: 76, bottom: 132, side: 88 },
  aim: { right: 162, bottom: 172, side: 62 },
  jump: { right: 52, bottom: 46, side: 66 },
  crouch: { right: 128, bottom: 50, side: 56 },
  reload: { right: 176, bottom: 104, side: 52 },
  use: { right: 52, bottom: 216, side: 52 },
} as const satisfies Partial<Record<Action, Place>>;

export type TouchButton = keyof typeof TOUCH_BUTTONS;
export const TOUCH_BUTTON_NAMES = Object.keys(TOUCH_BUTTONS) as TouchButton[];

export interface TouchLayout {
  /** Tamanho dos botões, em vezes. */
  scale: number;
  sensitivity: number;
  opacity: number;
  /** Alcance máximo da trava de alvo, em metros. */
  lockRange: number;
  targetLock: boolean;
  /** A mira anda mais devagar em cima de um inimigo. */
  assist: boolean;
  /** Botões que a pessoa arrastou: centro contado do canto de baixo à direita. */
  moved: Partial<Record<TouchButton, readonly [right: number, bottom: number]>>;
}

export const SCALE_RANGE = [0.7, 1.6] as const;
export const SENSITIVITY_RANGE = [0.3, 3] as const;
export const OPACITY_RANGE = [0.3, 1] as const;
export const LOCK_RANGE = [10, 45] as const;
const FARTHEST = 3000;

export const DEFAULT_LAYOUT: TouchLayout = { scale: 1, sensitivity: 1, opacity: 0.72, lockRange: 30, targetLock: true, assist: true, moved: {} };

const within = (value: unknown, [min, max]: readonly [number, number], fallback: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : fallback;

export function cleanLayout(data: unknown): TouchLayout {
  const saved = (typeof data === 'object' && data !== null ? data : {}) as Partial<Record<keyof TouchLayout, unknown>>;
  const places = (typeof saved.moved === 'object' && saved.moved !== null ? saved.moved : {}) as Record<string, unknown>;
  const moved: TouchLayout['moved'] = {};
  for (const name of TOUCH_BUTTON_NAMES) {
    const place = places[name];
    if (Array.isArray(place) && place.length === 2 && place.every(Number.isFinite)) {
      moved[name] = [within(place[0], [0, FARTHEST], 0), within(place[1], [0, FARTHEST], 0)];
    }
  }
  return {
    scale: within(saved.scale, SCALE_RANGE, DEFAULT_LAYOUT.scale),
    sensitivity: within(saved.sensitivity, SENSITIVITY_RANGE, DEFAULT_LAYOUT.sensitivity),
    opacity: within(saved.opacity, OPACITY_RANGE, DEFAULT_LAYOUT.opacity),
    lockRange: within(saved.lockRange, LOCK_RANGE, DEFAULT_LAYOUT.lockRange),
    targetLock: typeof saved.targetLock === 'boolean' ? saved.targetLock : DEFAULT_LAYOUT.targetLock,
    assist: typeof saved.assist === 'boolean' ? saved.assist : DEFAULT_LAYOUT.assist,
    moved,
  };
}

export function loadLayout(): TouchLayout {
  try {
    return cleanLayout(JSON.parse(loadText(TOUCH_KEY) ?? 'null'));
  } catch {
    return cleanLayout(null);
  }
}

export function saveLayout(layout: TouchLayout): void {
  saveText(TOUCH_KEY, JSON.stringify(layout));
}

/** Onde o botão fica nesta tela. Nunca sai dela, mesmo que o lugar tenha vindo de um tablet. */
export function placeButton(name: TouchButton, { scale, moved }: TouchLayout, width: number, height: number): Place {
  const base = TOUCH_BUTTONS[name];
  const side = Math.round(base.side * scale);
  const [right, bottom] = moved[name] ?? [base.right * scale, base.bottom * scale];
  const inside = (value: number, limit: number) => Math.max(side / 2, Math.min(limit - side / 2, value));
  return { right: inside(right, width), bottom: inside(bottom, height), side };
}
