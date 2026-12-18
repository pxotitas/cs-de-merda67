const SOURCE = 'let timer; onmessage = ({ data }) => { clearInterval(timer); if (data) timer = setInterval(() => postMessage(0), 1000 / 60); };';

/** Relógio que não congela com a aba escondida, porque roda num Worker. */
export class BackgroundTicker {
  private readonly worker = new Worker(URL.createObjectURL(new Blob([SOURCE], { type: 'text/javascript' })));
  private last = 0;
  private running = false;

  constructor(onTick: (dt: number) => void) {
    this.worker.onmessage = () => {
      if (!this.running) return;
      const now = performance.now();
      const dt = (now - this.last) / 1000;
      this.last = now;
      onTick(dt);
    };
  }

  setRunning(running: boolean): void {
    if (running === this.running) return;
    this.running = running;
    this.last = performance.now();
    this.worker.postMessage(running);
  }
}
