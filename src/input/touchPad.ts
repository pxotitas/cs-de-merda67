import { find } from '../ui/dom';
import type { Action } from './bindings';
import type { Controls } from './controls';
import { readStick } from './stick';
import { loadLayout, placeButton, saveLayout, TOUCH_BUTTON_NAMES, type TouchButton, type TouchLayout } from './touchLayout';

const STICK_RADIUS = 56;
/** Parte da tela, a partir da esquerda, em que o dedo vira alavanca. */
const STICK_SIDE = 0.4;

interface Finger {
  move(e: PointerEvent): void;
  end(): void;
}

/** Controles de toque: alavanca na esquerda, mira na direita e os botões por cima. */
export class TouchPad {
  /** Nesta arma mirar liga e desliga com um toque. Nas outras, vale enquanto o dedo está nela. */
  aimStays: () => boolean = () => false;
  onTargetLock: (on: boolean) => void = () => {};
  private lockOn = false;
  layout = loadLayout();
  private editing = false;
  private readonly root = find<HTMLElement>('#touch');
  private readonly stick = find<HTMLElement>('#stick');
  private readonly knob = find<HTMLElement>('#stick i');
  private readonly buttons = new Map(TOUCH_BUTTON_NAMES.map((name) => [name, find<HTMLButtonElement>(`#touch [data-touch='${name}']`)]));
  private readonly fingers = new Map<number, Finger>();
  private readonly latched = new Set<Action>();
  private walking: readonly Action[] = [];
  private stickTaken = false;

  constructor(private readonly controls: Controls) {
    this.root.addEventListener('pointerdown', (e) => this.down(e));
    this.root.addEventListener('pointermove', (e) => this.fingers.get(e.pointerId)?.move(e));
    for (const type of ['pointerup', 'pointercancel'] as const) {
      this.root.addEventListener(type, (e) => {
        this.fingers.get(e.pointerId)?.end();
        this.fingers.delete(e.pointerId);
      });
    }
    document.querySelectorAll('#slots li').forEach((slot, i) => {
      slot.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        if (this.latched.has('aim')) this.toggle('aim');
        this.tap(`slot${i + 1}` as Action);
      });
    });
    find('#touch-pause').addEventListener('click', () => controls.pause());
    find('#touch-turn-pause').addEventListener('click', () => controls.pause());
    find('#touch-camera').addEventListener('click', () => this.tap('camera'));
    find<HTMLButtonElement>('#touch-lock').addEventListener('click', () => {
      if (!this.layout.targetLock) return;
      this.setTargetLock(!this.lockOn);
      this.onTargetLock(this.lockOn);
    });
    find('#touch-chat').addEventListener('click', () => this.tap('chat'));
    find('#touch-scoreboard').addEventListener('click', () => this.toggle('scoreboard'));
    find('#touch-done').addEventListener('click', () => this.edit(false));
    find('#touch-reset').addEventListener('click', () => this.setLayout({ ...this.layout, moved: {} }));
    // Pega a tela girando e também a hora em que os botões aparecem.
    new ResizeObserver(() => this.arrange()).observe(this.root);
    this.setLayout(this.layout, false);
  }

  setLayout(layout: TouchLayout, save = true): void {
    this.layout = layout;
    this.controls.touchSensitivity = layout.sensitivity;
    if (save) saveLayout(layout);
    const lockButton = find<HTMLButtonElement>('#touch-lock');
    lockButton.disabled = !layout.targetLock;
    if (!layout.targetLock && this.lockOn) {
      this.setTargetLock(false);
      this.onTargetLock(false);
    }
    this.arrange();
  }

  /** Relê o que está salvo, quando a conta trouxe outro arranjo. */
  refresh(): void {
    this.setLayout(loadLayout(), false);
  }

  setTargetLock(on: boolean): void {
    this.lockOn = on && this.layout.targetLock;
    const button = find<HTMLButtonElement>('#touch-lock');
    button.classList.toggle('on', this.lockOn);
    button.ariaPressed = String(this.lockOn);
    if (!this.lockOn) button.classList.remove('target-found');
  }

  setTargetFound(found: boolean): void {
    find('#touch-lock').classList.toggle('target-found', found && this.lockOn);
  }

  /** Desliga o que ficou ligado com um toque, como agachar e mirar. */
  unlatch(): void {
    for (const action of [...this.latched]) this.toggle(action);
  }

  /** Solta tudo: ao pausar ou abrir o chat. */
  reset(): void {
    for (const finger of this.fingers.values()) finger.end();
    this.fingers.clear();
    this.unlatch();
    if (this.lockOn) {
      this.setTargetLock(false);
      this.onTargetLock(false);
    }
  }

  /** Arrastar os botões em vez de jogar. */
  edit(on: boolean): void {
    this.reset();
    this.editing = on;
    document.body.classList.toggle('arranging', on);
    this.arrange();
  }

  private arrange(): void {
    const { clientWidth, clientHeight } = this.root;
    if (clientWidth === 0) return;
    for (const [name, button] of this.buttons) {
      const { right, bottom, side } = placeButton(name, this.layout, clientWidth, clientHeight);
      Object.assign(button.style, { width: `${side}px`, height: `${side}px`, right: `${right - side / 2}px`, bottom: `${bottom - side / 2}px`, opacity: String(this.layout.opacity) });
    }
  }

  private down(e: PointerEvent): void {
    const pressed = (e.target as Element).closest('button');
    const name = pressed?.dataset.touch as TouchButton | undefined;
    if (pressed && !name) return;
    // Sem isto o navegador ainda manda um clique de mouse depois do toque.
    e.preventDefault();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    this.root.setPointerCapture(e.pointerId);
    const finger = this.editing ? name && this.dragButton(name) : name ? this.holdButton(name, e) : this.freeFinger(e);
    if (finger) this.fingers.set(e.pointerId, finger);
  }

  private freeFinger(e: PointerEvent): Finger {
    return !this.stickTaken && e.clientX < innerWidth * STICK_SIDE ? this.holdStick(e) : this.turn(e);
  }

  private turn(start: PointerEvent): Finger {
    let { clientX: x, clientY: y } = start;
    return {
      move: (e) => {
        this.controls.drag(e.clientX - x, e.clientY - y);
        ({ clientX: x, clientY: y } = e);
      },
      end: () => {},
    };
  }

  private holdButton(name: TouchButton, start: PointerEvent): Finger {
    if (name === 'crouch' || (name === 'aim' && this.aimStays())) {
      this.toggle(name);
      return this.turn(start);
    }
    const button = this.buttons.get(name)!;
    button.classList.add('on');
    this.controls.push(name);
    return {
      // O dedo que atira também mira.
      move: this.turn(start).move,
      end: () => {
        button.classList.remove('on');
        this.controls.lift(name);
      },
    };
  }

  private holdStick(start: PointerEvent): Finger {
    this.stickTaken = true;
    const box = this.root.getBoundingClientRect();
    const center = { x: start.clientX, y: start.clientY };
    this.stick.classList.add('on');
    Object.assign(this.stick.style, { left: `${center.x - box.left}px`, top: `${center.y - box.top}px` });
    return {
      move: (e) => {
        const [x, y] = [(e.clientX - center.x) / STICK_RADIUS, (e.clientY - center.y) / STICK_RADIUS];
        const { held, sprint } = readStick(x, y);
        this.walk(held);
        this.controls.running = sprint;
        this.stick.classList.toggle('running', sprint);
        const shrink = STICK_RADIUS / Math.max(1, Math.hypot(x, y));
        this.knob.style.transform = `translate(${x * shrink}px, ${y * shrink}px)`;
      },
      end: () => {
        this.stickTaken = false;
        this.walk([]);
        this.controls.running = false;
        this.stick.classList.remove('on', 'running');
        for (const property of ['left', 'top']) this.stick.style.removeProperty(property);
        this.knob.style.removeProperty('transform');
      },
    };
  }

  private walk(held: readonly Action[]): void {
    for (const action of this.walking) if (!held.includes(action)) this.controls.lift(action);
    for (const action of held) if (!this.walking.includes(action)) this.controls.push(action);
    this.walking = held;
  }

  private dragButton(name: TouchButton): Finger {
    return {
      move: (e) => {
        const box = this.root.getBoundingClientRect();
        this.layout = { ...this.layout, moved: { ...this.layout.moved, [name]: [Math.round(box.right - e.clientX), Math.round(box.bottom - e.clientY)] } };
        this.arrange();
      },
      end: () => this.setLayout(this.layout),
    };
  }

  private tap(action: Action): void {
    this.controls.push(action);
    this.controls.lift(action);
  }

  private toggle(action: Action): void {
    const on = !this.latched.has(action);
    if (on) {
      this.latched.add(action);
      this.controls.push(action);
    } else {
      this.latched.delete(action);
      this.controls.lift(action);
    }
    const button = this.buttons.get(action as TouchButton) ?? find<HTMLButtonElement>(`#touch-${action}`);
    button.classList.toggle('on', on);
    button.ariaPressed = String(on);
  }
}
