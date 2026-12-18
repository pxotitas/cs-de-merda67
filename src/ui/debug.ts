import type { WebGLRenderer } from 'three';
import type { PlayerState } from '../sim/types';

/** Painel do F3: fps, posição e custo do render. A posição ajuda a montar mapa. */
export class DebugPanel {
  private readonly element = document.querySelector<HTMLElement>('#debug')!;
  private frames = 0;
  private elapsed = 0;

  constructor() {
    addEventListener('keydown', (e) => {
      if (e.code !== 'F3') return;
      e.preventDefault();
      this.element.hidden = !this.element.hidden;
    });
  }

  update(dt: number, player: PlayerState, renderer: WebGLRenderer): void {
    this.frames++;
    this.elapsed += dt;
    if (this.elapsed < 0.25) return;
    const fps = Math.round(this.frames / this.elapsed);
    this.frames = 0;
    this.elapsed = 0;
    if (this.element.hidden) return;
    const position = [player.x, player.y, player.z].map((n) => n.toFixed(1)).join('  ');
    const speed = Math.hypot(player.vx, player.vz).toFixed(1);
    const { calls, triangles } = renderer.info.render;
    this.element.textContent = `${fps} fps\npos ${position}\nvel ${speed} m/s\n${calls} calls, ${triangles} tri`;
  }
}
