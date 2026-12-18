import { isMouseLocked } from '../browser/mouse';
import { quantizeYaw } from '../net/protocol';
import type { LocalInput } from '../session/session';

const MAX_PITCH = Math.PI / 2 - 0.02;
const RADIANS_PER_PIXEL = 0.0022;
const SETTLE_MS = 120;
/** Cada aperto vale por poucos ticks: segurar espaço não emenda pulos, como no CS. */
const JUMP_BUFFER = 5;

/** O resto do teclado fica livre: F5, F11, volume, atalhos do sistema. */
const GAME_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'Space', 'ShiftLeft', 'Tab', 'Slash', 'Quote']);

/** Teclado e mouse. Agachar não usa Ctrl porque Ctrl+W fecha a aba. */
export class Controls implements LocalInput {
  readonly look = { yaw: 0, pitch: 0 };
  sensitivity = 1;
  private readonly keys = new Set<string>();
  private lockedAt = 0;
  private jumpTicks = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    addEventListener('keydown', (e) => {
      if (!this.locked) return;
      if (!GAME_KEYS.has(e.code) || e.metaKey || e.altKey) return;
      e.preventDefault();
      if (e.code === 'Space' && !e.repeat) this.jumpTicks = JUMP_BUFFER;
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    document.addEventListener('pointerlockchange', () => {
      this.keys.clear();
      this.lockedAt = performance.now();
    });
    document.addEventListener('wheel', () => {
      if (this.locked) this.jumpTicks = JUMP_BUFFER;
    });
    document.addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      // Logo depois de travar o mouse, o navegador pode mandar um salto enorme.
      if (performance.now() - this.lockedAt < SETTLE_MS) return;
      const scale = RADIANS_PER_PIXEL * this.sensitivity;
      this.look.yaw -= e.movementX * scale;
      this.look.pitch = Math.min(MAX_PITCH, Math.max(-MAX_PITCH, this.look.pitch - e.movementY * scale));
    });
  }

  get locked(): boolean {
    return isMouseLocked(this.canvas);
  }

  read(): ReturnType<LocalInput['read']> {
    const axis = (positive: string, negative: string) =>
      Number(this.keys.has(positive)) - Number(this.keys.has(negative));
    const jump = this.jumpTicks > 0;
    this.jumpTicks = Math.max(0, this.jumpTicks - 1);
    return {
      pitch: this.look.pitch,
      input: {
        forward: axis('KeyW', 'KeyS'),
        right: axis('KeyD', 'KeyA'),
        yaw: quantizeYaw(this.look.yaw),
        jump,
        crouch: this.keys.has('KeyC'),
        walk: this.keys.has('ShiftLeft'),
      },
    };
  }
}
