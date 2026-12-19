import type { GameAudio } from './audio/audio';
import { JANITOR_STATE, type JanitorView } from './combat/janitor';
import type { Stage } from './render/stage';
import { find } from './ui/dom';

const NEAR = 16;
const STEP = { roaming: 0.95, hunting: 0.36 };
const DARKEST = 0.85;

/** O medo dos backrooms: zumbido de lâmpada, passos dele chegando e a tela fechando quando ele tá perto. */
export class Horror {
  private readonly shade = find<HTMLElement>('#dread');
  private stepIn = 0;
  private dread = 0;
  private state = -1;

  constructor(private readonly stage: Stage, private readonly audio: GameAudio) {}

  update(view: JanitorView | null, haunted: boolean, dt: number): void {
    this.stage.janitor.update(view, dt, performance.now() / 1000);
    this.audio.setHum(haunted);
    const here = view && view[4] !== JANITOR_STATE.gone ? view : null;
    const eye = this.stage.camera.position;
    const gap = here ? Math.hypot(here[0] - eye.x, here[2] - eye.z) : Infinity;
    const hunting = here?.[4] === JANITOR_STATE.hunting;
    const wanted = hunting ? Math.max(0, 1 - gap / NEAR) : 0;
    this.dread += (wanted - this.dread) * (1 - Math.exp(-3 * dt));
    const opacity = String(Math.round(this.dread * DARKEST * 40) / 40);
    if (this.shade.style.opacity !== opacity) this.shade.style.opacity = opacity;
    if (hunting && this.state !== JANITOR_STATE.hunting && gap < NEAR) this.audio.play('sky_rage', { gain: 0.4, pitch: 0.55 });
    this.state = here?.[4] ?? -1;
    if (!here) return;
    this.stepIn -= dt;
    if (this.stepIn > 0) return;
    this.stepIn = hunting ? STEP.hunting : STEP.roaming;
    this.audio.play('step', { gain: 1.1, pitch: 0.5, at: { x: here[0], y: 0, z: here[2] }, reach: 5 });
  }
}
