import { ctrlIsSafe } from '../browser/fullscreen';
import type { PlayerInput } from '../sim/types';

const MAX_PITCH = Math.PI / 2 - 0.02;
const RADIANS_PER_PIXEL = 0.0022;
const SETTLE_MS = 120;

/** Teclado e mouse. Fora da tela cheia, agachar é só no C: Ctrl+W fecharia a aba. */
export class Controls {
  readonly look = { yaw: 0, pitch: 0 };
  sensitivity = 1;
  private readonly keys = new Set<string>();
  private lockedAt = 0;
  private wheelJump = false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    addEventListener('keydown', (e) => {
      if (!this.locked) return;
      if (!e.metaKey) e.preventDefault();
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    document.addEventListener('pointerlockchange', () => {
      this.keys.clear();
      this.lockedAt = performance.now();
    });
    document.addEventListener('wheel', () => {
      if (this.locked) this.wheelJump = true;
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
    return document.pointerLockElement === this.canvas;
  }

  /** Tenta o mouse sem aceleração do sistema; nem todo navegador aceita. */
  async lock(): Promise<void> {
    try {
      await this.canvas.requestPointerLock({ unadjustedMovement: true });
    } catch (error) {
      if (!(error instanceof DOMException) || error.name !== 'NotSupportedError') throw error;
      await this.canvas.requestPointerLock();
    }
  }

  read(): PlayerInput {
    const axis = (positive: string, negative: string) =>
      Number(this.keys.has(positive)) - Number(this.keys.has(negative));
    const jump = this.keys.has('Space') || this.wheelJump;
    this.wheelJump = false;
    return {
      forward: axis('KeyW', 'KeyS'),
      right: axis('KeyD', 'KeyA'),
      yaw: this.look.yaw,
      jump,
      crouch: this.keys.has('KeyC') || (ctrlIsSafe() && this.keys.has('ControlLeft')),
      walk: this.keys.has('ShiftLeft'),
    };
  }
}
