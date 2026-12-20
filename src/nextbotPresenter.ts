import type { GameAudio } from './audio/audio';
import { NEXTBOT_STATE, type NextbotView } from './combat/nextbot';
import type { NextbotMesh } from './render/nextbotMesh';
import type { Stage } from './render/stage';
import { find } from './ui/dom';

const NEAR = 14;
const DARKEST = 0.7;
const DARKEN = 4;
const LOUD = { gain: 1.1, reach: 5 };
const SCREAM_REACH = 18;

/** Os nextbots na tela e nos ouvidos: grito quando um sai do quadro ou te vê, música estourada e a tela fechando quando chega perto. */
export class NextbotPresenter {
  private readonly shade = find<HTMLElement>('#dread');
  private dread = 0;
  /** Quais estavam atrás de alguém no quadro anterior. O do quadro na parede é o -1. */
  private readonly angry = new Set<number>();

  constructor(private readonly stage: Stage, private readonly audio: GameAudio) {}

  update(view: NextbotView | null, strollers: readonly NextbotView[], dt: number): void {
    const eye = this.stage.camera.position;
    const seconds = performance.now() / 1000;
    const chasers: { x: number; y: number; z: number; gap: number }[] = [];
    const show = (id: number, mesh: NextbotMesh, one: NextbotView | null) => {
      mesh.update(one, eye, dt, seconds + id);
      const { x, y, z } = mesh.group.position;
      const at = { x, y: y + 1, z };
      const awake = one !== null && one[4] !== NEXTBOT_STATE.strolling;
      if (awake && !this.angry.has(id)) this.audio.play('nextbot_spawn', { at, reach: SCREAM_REACH });
      if (awake) this.angry.add(id);
      else this.angry.delete(id);
      if (one?.[4] === NEXTBOT_STATE.chasing) chasers.push({ ...at, gap: Math.hypot(x - eye.x, at.y - eye.y, z - eye.z) });
    };
    show(-1, this.stage.nextbot, view);
    this.stage.roamers.forEach((mesh, i) => show(i, mesh, strollers.find((one) => one[3] === i) ?? null));

    const closest = chasers.sort((a, b) => a.gap - b.gap)[0];
    const threat = closest ? Math.max(0, 1 - closest.gap / NEAR) : 0;
    this.audio.setNextbot(closest ?? null, LOUD.gain, 1 + threat * 0.15, LOUD.reach);
    this.dread += (threat - this.dread) * (1 - Math.exp(-DARKEN * dt));
    const opacity = String(Math.round(this.dread * DARKEST * 40) / 40);
    if (this.shade.style.opacity !== opacity) this.shade.style.opacity = opacity;
  }
}
