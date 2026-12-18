import { isMouseLocked } from '../browser/mouse';
import { quantizeAngle, quantizeYaw } from '../net/protocol';
import type { LocalInput } from '../session/session';
import type { Slot } from '../sim/weapons';

const MAX_PITCH = Math.PI / 2 - 0.02;
const RADIANS_PER_PIXEL = 0.0022;
const SETTLE_MS = 120;
/** Apertar o pulo um pouco antes de cair ainda vale (em ticks). */
const JUMP_BUFFER = 7;
/** O X existe pra quem joga em janela, onde Ctrl+W fecha a aba. */
const SPRINT_KEYS = new Set(['ControlLeft', 'KeyX']);
const SLOT_KEYS = ['Digit1', 'Digit2', 'Digit3'];
const FIRE = 'mouse0';
const ALT = 'mouse2';

/** O resto do teclado fica livre: F5, F11, volume, atalhos do sistema. */
const GAME_KEYS = new Set([
  ...['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'KeyR', 'KeyQ', 'KeyB', 'Space', 'ShiftLeft', 'AltLeft', 'Tab', 'Slash', 'Quote'],
  ...SPRINT_KEYS,
  ...SLOT_KEYS,
]);

/** Teclado e mouse. Correr liga e desliga com um toque, então o Ctrl não fica segurado junto do W. */
export class Controls implements LocalInput {
  readonly look = { yaw: 0, pitch: 0 };
  sensitivity = 1;
  /** Aproximação da luneta: a mira fica mais lenta na mesma medida. */
  zoom = 1;
  /** Corrida ligada. Desliga sozinha ao parar de andar ou ficar sem fôlego. */
  sprint = false;
  onArsenal = () => {};
  onCamera = () => {};
  private readonly keys = new Set<string>();
  /** Apertos desde o último tick, pra clique rápido não se perder entre dois ticks. */
  private readonly pressed = new Set<string>();
  private lockedAt = 0;
  private jumpTicks = 0;
  private slot: Slot = 0;
  private lastSlot: Slot = 1;

  constructor(private readonly canvas: HTMLCanvasElement) {
    addEventListener('keydown', (e) => {
      if (!this.locked) return;
      if (!GAME_KEYS.has(e.code) || e.metaKey) return;
      e.preventDefault();
      if (e.repeat) return;
      if (e.code === 'Space') this.jumpTicks = JUMP_BUFFER;
      if (SPRINT_KEYS.has(e.code)) this.sprint = !this.sprint;
      if (e.code === 'AltLeft') this.onCamera();
      if (e.code === 'KeyB') this.onArsenal();
      this.press(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    document.addEventListener('mousedown', (e) => {
      if (this.locked) this.press(`mouse${e.button}`);
    });
    document.addEventListener('mouseup', (e) => this.keys.delete(`mouse${e.button}`));
    document.addEventListener('contextmenu', (e) => {
      if (this.locked) e.preventDefault();
    });
    addEventListener('blur', () => this.release());
    document.addEventListener('pointerlockchange', () => {
      this.release();
      this.lockedAt = performance.now();
    });
    document.addEventListener('wheel', () => {
      if (this.locked) this.jumpTicks = JUMP_BUFFER;
    });
    document.addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      // Logo depois de travar o mouse, o navegador pode mandar um salto enorme.
      if (performance.now() - this.lockedAt < SETTLE_MS) return;
      const scale = (RADIANS_PER_PIXEL * this.sensitivity) / this.zoom;
      this.look.yaw -= e.movementX * scale;
      this.look.pitch = Math.min(MAX_PITCH, Math.max(-MAX_PITCH, this.look.pitch - e.movementY * scale));
    });
  }

  private press(code: string): void {
    this.keys.add(code);
    this.pressed.add(code);
  }

  private release(): void {
    this.keys.clear();
    this.pressed.clear();
  }

  get locked(): boolean {
    return isMouseLocked(this.canvas);
  }

  get scoreboard(): boolean {
    return this.keys.has('Tab');
  }

  /** Conta qual arma está na mão, pro Q saber qual era a anterior. */
  holding(slot: Slot): void {
    if (slot === this.slot) return;
    this.lastSlot = this.slot;
    this.slot = slot;
  }

  private takeSlot(): number {
    if (this.pressed.has('KeyQ')) return this.lastSlot + 1;
    return SLOT_KEYS.findIndex((key) => this.pressed.has(key)) + 1;
  }

  read(): ReturnType<LocalInput['read']> {
    const held = (code: string) => this.keys.has(code) || this.pressed.has(code);
    const axis = (positive: string, negative: string) => Number(this.keys.has(positive)) - Number(this.keys.has(negative));
    const jump = this.keys.has('Space') || this.jumpTicks > 0;
    this.jumpTicks = Math.max(0, this.jumpTicks - 1);
    const fire = held(FIRE);
    if (!this.keys.has('KeyW') || this.keys.has('ShiftLeft') || fire) this.sprint = false;
    const command = {
      pitch: quantizeAngle(this.look.pitch),
      input: {
        forward: axis('KeyW', 'KeyS'),
        right: axis('KeyD', 'KeyA'),
        yaw: quantizeYaw(this.look.yaw),
        jump,
        crouch: this.keys.has('KeyC'),
        walk: this.keys.has('ShiftLeft'),
        sprint: this.sprint,
        fire,
        alt: held(ALT),
        reload: this.pressed.has('KeyR'),
        slot: this.takeSlot(),
      },
    };
    this.pressed.clear();
    return command;
  }
}
