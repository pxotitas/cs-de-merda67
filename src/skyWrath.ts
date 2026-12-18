import { Vector3 } from 'three';
import type { GameAudio } from './audio/audio';
import type { WrathView } from './combat/wrath';
import type { Stage } from './render/stage';
import { skyBodyAt } from './sim/daylight';
import { find } from './ui/dom';

const OMENS = ['o sol viu isso', 'a lua viu isso'];
/** Velocidade com que o vermelho entra e sai, por segundo. */
const REDDEN = 2.6;
const CALM = 0.8;
const REDNESS = 0.5;
const SHAKE_RANGE = 30;
const BLAST_RADIUS = 6;

/** A vingança do sol e da lua na tela: tudo vermelho, o aviso, o raio e os sons. */
export class SkyWrath {
  private readonly filter = find<HTMLElement>('#wrath');
  private readonly omen = find<HTMLElement>('#omen');
  private shown = 0;
  private struck = false;
  private body = 0;
  private rage = 0;

  constructor(private readonly stage: Stage, private readonly audio: GameAudio, private readonly onShake: (strength: number) => void) {}

  /** placeOf: onde está um jogador, ou null se ele já saiu. */
  update(view: WrathView | null, placeOf: (id: number) => { x: number; y: number; z: number } | null, dt: number): void {
    this.stage.beam.update(dt);
    if (view) this.follow(view, placeOf);
    this.omen.hidden = !view || this.struck;
    if (!view && this.rage === 0) return;
    this.rage = Math.min(1, Math.max(0, this.rage + (view ? REDDEN : -CALM) * dt));
    this.filter.style.opacity = String(Math.round(this.rage * REDNESS * 50) / 50);
    this.stage.backdrop.setRage(this.body, this.rage);
  }

  private follow([id, body, target, struck]: WrathView, placeOf: (id: number) => { x: number; y: number; z: number } | null): void {
    if (id !== this.shown) {
      this.shown = id;
      this.struck = false;
      this.body = body;
      this.omen.textContent = OMENS[body];
      this.audio.play('sky_rage', { gain: 0.9 });
    }
    if (struck === 0 || this.struck) return;
    this.struck = true;
    const place = placeOf(target);
    if (!place) return;
    const at = new Vector3(place.x, place.y, place.z);
    this.stage.beam.strike(body, at, new Vector3().copy(skyBodyAt(body, this.stage.night)));
    this.stage.blasts.burst('blast', at, BLAST_RADIUS);
    this.audio.play('sky_beam', { gain: 1 });
    this.onShake(Math.max(0.25, 1 - this.stage.camera.position.distanceTo(at) / SHAKE_RANGE));
  }

  clear(): void {
    this.rage = 0;
    this.shown = 0;
    this.struck = false;
    this.omen.hidden = true;
    this.filter.style.opacity = '0';
    this.stage.beam.clear();
    this.stage.backdrop.setRage(this.body, 0);
  }
}
