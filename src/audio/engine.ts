import type { Point } from './audio';

const IDLE_PITCH = 42;
const PITCH_PER_SPEED = 5.2;
const LOUD = 0.11;
const EASE = 0.06;

/** Motor feito na hora, sem arquivo: duas ondas desafinadas passando num filtro que abre com a velocidade. */
export class Engine {
  private readonly waves: readonly OscillatorNode[];
  private readonly filter: BiquadFilterNode;
  private readonly loudness: GainNode;
  private readonly panner: PannerNode;

  constructor(private readonly context: AudioContext, output: AudioNode) {
    this.filter = new BiquadFilterNode(context, { type: 'lowpass', frequency: 300, Q: 2 });
    this.loudness = new GainNode(context, { gain: 0 });
    this.panner = new PannerNode(context, { panningModel: 'equalpower', distanceModel: 'inverse', refDistance: 5 });
    this.waves = (['sawtooth', 'square'] as const).map((type) => new OscillatorNode(context, { type, frequency: IDLE_PITCH }));
    for (const wave of this.waves) {
      wave.connect(this.filter);
      wave.start();
    }
    this.filter.connect(this.loudness).connect(this.panner).connect(output);
  }

  /** speed em metros por segundo, ou null pra calar. */
  set(speed: number | null, at: Point, toy = false): void {
    const now = this.context.currentTime;
    const move = (param: AudioParam, value: number) => param.setTargetAtTime(value, now, EASE);
    move(this.loudness.gain, speed === null ? 0 : LOUD);
    if (speed === null) return;
    // Troca de marcha: o tom sobe, cai um pouco e sobe de novo.
    const gear = Math.min(4, Math.floor(speed / 5));
    const pitch = (IDLE_PITCH + (speed - gear * 2.6) * PITCH_PER_SPEED) * (toy ? 1.7 : 1);
    move(this.waves[0].frequency, pitch);
    move(this.waves[1].frequency, pitch * 0.503);
    move(this.filter.frequency, 260 + speed * 55);
    move(this.panner.positionX, at.x);
    move(this.panner.positionY, at.y);
    move(this.panner.positionZ, at.z);
  }
}
