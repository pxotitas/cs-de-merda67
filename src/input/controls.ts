import { isCapturingKeys } from '../browser/fullscreen';
import { isMouseLocked } from '../browser/mouse';
import type { PlayerInput } from '../sim/types';

const MAX_PITCH = Math.PI / 2 - 0.02;
const RADIANS_PER_PIXEL = 0.0022;
const SETTLE_MS = 120;
/** Apertar o pulo um pouco antes de cair ainda vale (em ticks). */
const JUMP_BUFFER = 7;

/** O resto do teclado fica livre: F5, F11, volume, atalhos do sistema. */
const GAME_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyC', 'Space', 'ShiftLeft', 'ControlLeft', 'Tab', 'Slash', 'Quote']);

/** Teclado e mouse. O Ctrl só agacha com as teclas capturadas: senão Ctrl+W fecharia a aba. */
export class Controls {
  readonly look = { yaw: 0, pitch: 0 };
  sensitivity = 1;
  private readonly keys = new Set<string>();
  private lockedAt = 0;
  private jumpTicks = 0;

  constructor(private readonly canvas: HTMLCanvasElement) {
    addEventListener('keydown', (e) => {
      if (!this.locked) return;
      // Com as teclas capturadas, o navegador entrega o Esc pro jogo em vez de soltar o mouse.
      if (e.code === 'Escape') document.exitPointerLock();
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

  read(): PlayerInput {
    const axis = (positive: string, negative: string) =>
      Number(this.keys.has(positive)) - Number(this.keys.has(negative));
    const jump = this.keys.has('Space') || this.jumpTicks > 0;
    this.jumpTicks = Math.max(0, this.jumpTicks - 1);
    return {
      forward: axis('KeyW', 'KeyS'),
      right: axis('KeyD', 'KeyA'),
      yaw: this.look.yaw,
      jump,
      crouch: this.keys.has('KeyC') || (isCapturingKeys() && this.keys.has('ControlLeft')),
      walk: this.keys.has('ShiftLeft'),
    };
  }
}
