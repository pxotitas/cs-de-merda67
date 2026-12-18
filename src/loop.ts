export const FRAME_LIMITS = ['vsync', '120', '240', 'livre'] as const;
export type FrameLimit = (typeof FRAME_LIMITS)[number];

/**
 * Loop de quadros. Com vsync segue o monitor; sem ele, o jogo se reagenda sozinho
 * por mensagem, que não tem o atraso mínimo dos timers do navegador.
 */
export class FrameLoop {
  private limit: FrameLimit = 'vsync';
  private running = false;
  private last = 0;
  private ticket = 0;
  private readonly channel = new MessageChannel();

  constructor(
    private readonly onFrame: (dt: number) => void,
    /** Sem vsync, diz se a placa de vídeo já deu conta dos quadros anteriores. */
    private readonly gpuReady: () => boolean,
  ) {
    this.channel.port1.onmessage = ({ data }) => this.pump(data as number);
  }

  setLimit(limit: FrameLimit): void {
    this.limit = limit;
    if (this.running) this.restart();
  }

  start(): void {
    if (this.running) return;
    this.running = true;
    this.restart();
  }

  stop(): void {
    this.running = false;
    this.ticket++;
  }

  private restart(): void {
    this.last = performance.now();
    this.schedule(++this.ticket);
  }

  private schedule(ticket: number): void {
    if (this.limit === 'vsync') requestAnimationFrame(() => this.pump(ticket));
    else this.channel.port2.postMessage(ticket);
  }

  private pump(ticket: number): void {
    if (ticket !== this.ticket) return;
    if (this.limit !== 'vsync' && !this.gpuReady()) {
      setTimeout(() => this.pump(ticket), 0);
      return;
    }
    const now = performance.now();
    const minimum = this.limit === 'vsync' || this.limit === 'livre' ? 0 : 1000 / Number(this.limit);
    if (now - this.last >= minimum - 0.1) {
      const dt = (now - this.last) / 1000;
      this.last = now;
      this.onFrame(dt);
    }
    this.schedule(ticket);
  }
}
