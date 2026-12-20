/** Desenha um quadro do bicho girando. */
export type Spin = (character: number, seconds: number, dt: number, context: CanvasRenderingContext2D) => void;

const COOK_SECONDS = 30;
const SIDE = 256;

/** Passou o mouse (ou o foco) num bicho: ele gira no prato, com a luz acesa e o relógio contando. */
export class Microwave {
  private readonly canvas = Object.assign(document.createElement('canvas'), { width: SIDE, height: SIDE });
  private readonly clock = document.createElement('time');
  private readonly context = this.canvas.getContext('2d')!;
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)');
  private option: HTMLElement | null = null;
  private character = 0;
  private startedAt = 0;
  private lastAt = 0;
  private frame = 0;

  constructor(private readonly spin: Spin) {
    this.canvas.ariaHidden = this.clock.ariaHidden = 'true';
  }

  watch(option: HTMLElement, character: number): void {
    option.addEventListener('pointerenter', () => this.start(option, character));
    option.addEventListener('pointerleave', () => this.stop(option));
    option.addEventListener('focusin', () => this.start(option, character));
    option.addEventListener('focusout', () => this.stop(option));
  }

  private start(option: HTMLElement, character: number): void {
    if (this.still.matches || option === this.option) return;
    if (this.option) this.stop(this.option);
    this.option = option;
    this.character = character;
    this.startedAt = this.lastAt = performance.now();
    option.classList.add('cooking');
    this.draw(this.startedAt);
    option.append(this.canvas, this.clock);
  }

  private stop(option: HTMLElement): void {
    if (option !== this.option) return;
    cancelAnimationFrame(this.frame);
    this.option = null;
    option.classList.remove('cooking');
    this.canvas.remove();
    this.clock.remove();
  }

  private draw(now: number): void {
    // A página fechou com o mouse em cima: não há quem avise.
    if (!this.option || (now > this.startedAt && this.option.offsetParent === null)) {
      if (this.option) this.stop(this.option);
      return;
    }
    // O relógio do primeiro quadro pode vir de um instante antes do mouse entrar.
    const seconds = Math.max(0, now - this.startedAt) / 1000;
    this.spin(this.character, seconds, Math.min(0.1, Math.max(0, now - this.lastAt) / 1000), this.context);
    this.lastAt = now;
    const left = COOK_SECONDS - (Math.floor(seconds) % COOK_SECONDS);
    this.clock.textContent = `0:${String(left).padStart(2, '0')}`;
    this.frame = requestAnimationFrame((at) => this.draw(at));
  }
}
