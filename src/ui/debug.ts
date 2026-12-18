import type { Stage } from '../render/stage';
import type { PlayerState } from '../sim/types';

/** Painel do F3: fps, resolução real e custo do render. A posição ajuda a montar mapa. */
export class DebugPanel {
  private readonly element = document.querySelector<HTMLElement>('#debug')!;
  private frames = 0;
  private elapsed = 0;
  private slowest = 0;
  private work = 0;

  constructor() {
    addEventListener('keydown', (e) => {
      if (e.code !== 'F3') return;
      e.preventDefault();
      this.element.hidden = !this.element.hidden;
    });
  }

  /** work: milissegundos que o jogo levou pra montar este quadro. */
  update(dt: number, work: number, player: PlayerState, stage: Stage, ping: number): void {
    this.frames++;
    this.elapsed += dt;
    this.work += work;
    this.slowest = Math.max(this.slowest, dt);
    if (this.elapsed < 0.5) return;
    if (!this.element.hidden) {
      const fps = Math.round(this.frames / this.elapsed);
      const position = [player.x, player.y, player.z].map((n) => n.toFixed(1)).join('  ');
      const { calls, triangles } = stage.renderer.info.render;
      const { width, height } = stage.viewport;
      this.element.textContent = [
        `${fps} fps (pior quadro ${Math.round(this.slowest * 1000)} ms)`,
        `cpu ${(this.work / this.frames).toFixed(1)} ms`,
        `${width} × ${height}`,
        `${calls} calls, ${triangles} tri`,
        `pos ${position}`,
        `ping ${ping} ms`,
      ].join('\n');
    }
    this.frames = this.elapsed = this.work = this.slowest = 0;
  }
}
