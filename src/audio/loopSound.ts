import type { Point } from './sounds';

const EASE = 0.06;
/** Salto maior que isto é teletransporte: deslizar até lá soaria como avião. */
const JUMP = 12;

/** Um som em volta que muda de volume, tom e lugar sem estalar. */
export class LoopSound {
  private readonly source: AudioBufferSourceNode;
  private readonly loudness: GainNode;
  private readonly panner: PannerNode;
  private readonly at: Point = { x: 0, y: 0, z: 0 };

  constructor(private readonly context: AudioContext, buffer: AudioBuffer, output: AudioNode, reach: number) {
    this.source = new AudioBufferSourceNode(context, { buffer, loop: true });
    this.loudness = new GainNode(context, { gain: 0 });
    this.panner = new PannerNode(context, { panningModel: 'equalpower', distanceModel: 'inverse', refDistance: reach });
    this.source.connect(this.loudness).connect(this.panner).connect(output);
    this.source.start();
  }

  set(gain: number, pitch: number, at: Point): void {
    const now = this.context.currentTime;
    this.loudness.gain.setTargetAtTime(gain, now, EASE);
    if (gain === 0) return;
    this.source.playbackRate.setTargetAtTime(pitch, now, EASE);
    const far = Math.hypot(at.x - this.at.x, at.z - this.at.z) > JUMP;
    for (const [param, axis] of [[this.panner.positionX, 'x'], [this.panner.positionY, 'y'], [this.panner.positionZ, 'z']] as const) {
      if (far) param.setValueAtTime(at[axis], now);
      else param.setTargetAtTime(at[axis], now, EASE);
      this.at[axis] = at[axis];
    }
  }
}
