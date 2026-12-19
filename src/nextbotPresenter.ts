import type { GameAudio } from './audio/audio';
import { NEXTBOT_STATE, type NextbotView } from './combat/nextbot';
import type { Stage } from './render/stage';
import { find } from './ui/dom';

const NEAR = 14;
const DARKEST = 0.7;
const DARKEN = 4;
const LOUD = { gain: 1.1, reach: 5 };
const SCREAM_REACH = 18;

/** O nextbot na tela e nos ouvidos: grito ao sair do quadro, música estourada e a tela fechando quando ele chega perto. */
export class NextbotPresenter {
  private readonly shade = find<HTMLElement>('#dread');
  private dread = 0;
  private out = false;

  constructor(private readonly stage: Stage, private readonly audio: GameAudio) {}

  update(view: NextbotView | null, dt: number): void {
    const eye = this.stage.camera.position;
    this.stage.nextbot.update(view, eye, dt, performance.now() / 1000);
    const { x, y, z } = this.stage.nextbot.group.position;
    const at = { x, y: y + 1, z };
    const chasing = view?.[4] === NEXTBOT_STATE.chasing;
    const gap = Math.hypot(x - eye.x, at.y - eye.y, z - eye.z);
    if (view && !this.out) this.audio.play('nextbot_spawn', { at, reach: SCREAM_REACH });
    this.out = view !== null;
    this.audio.setNextbot(chasing ? at : null, LOUD.gain, 1 + Math.max(0, 1 - gap / NEAR) * 0.15, LOUD.reach);
    const wanted = chasing ? Math.max(0, 1 - gap / NEAR) : 0;
    this.dread += (wanted - this.dread) * (1 - Math.exp(-DARKEN * dt));
    const opacity = String(Math.round(this.dread * DARKEST * 40) / 40);
    if (this.shade.style.opacity !== opacity) this.shade.style.opacity = opacity;
  }
}
