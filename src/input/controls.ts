import type { PlayerInput } from '../sim/types';

const MAX_PITCH = Math.PI / 2 - 0.02;
const RADIANS_PER_PIXEL = 0.0022;

/** Teclado e mouse. Agachar é no C porque Ctrl+W fecha a aba do navegador. */
export class Controls {
  readonly look = { yaw: 0, pitch: 0 };
  sensitivity = 1;
  private readonly keys = new Set<string>();
  private skipMove = false;

  constructor(private readonly canvas: HTMLCanvasElement) {
    addEventListener('keydown', (e) => {
      if (!this.locked) return;
      if (!e.ctrlKey && !e.metaKey) e.preventDefault();
      this.keys.add(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    addEventListener('blur', () => this.keys.clear());
    document.addEventListener('pointerlockchange', () => {
      this.keys.clear();
      // O primeiro movimento depois de travar o mouse pode vir com um salto enorme.
      this.skipMove = true;
    });
    document.addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      if (this.skipMove) {
        this.skipMove = false;
        return;
      }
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
    return {
      forward: axis('KeyW', 'KeyS'),
      right: axis('KeyD', 'KeyA'),
      yaw: this.look.yaw,
      jump: this.keys.has('Space'),
      crouch: this.keys.has('KeyC'),
      walk: this.keys.has('ShiftLeft'),
    };
  }
}
