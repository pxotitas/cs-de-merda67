const SOUNDS = ['click', 'jump', 'land', 'steps'] as const;
export type SoundName = (typeof SOUNDS)[number] | 'ambience';

export class GameAudio {
  private readonly context = new AudioContext();
  private readonly master = this.context.createGain();
  private readonly buffers = new Map<SoundName, AudioBuffer>();
  private steps: GainNode | null = null;

  constructor() {
    this.master.connect(this.context.destination);
  }

  async load(): Promise<void> {
    await Promise.all(SOUNDS.map((name) => this.fetchSound(name)));
  }

  private async fetchSound(name: SoundName): Promise<void> {
    const response = await fetch(`/sounds/${name}.mp3`);
    this.buffers.set(name, await this.context.decodeAudioData(await response.arrayBuffer()));
  }

  /** O navegador só libera som depois de um clique. */
  unlock(): void {
    void this.context.resume();
    if (this.steps) return;
    this.steps = this.loop('steps', 0);
    // O som ambiente é o maior arquivo, então só baixa depois que o jogo já abriu.
    this.fetchSound('ambience').then(
      () => this.loop('ambience', 0.25),
      () => undefined,
    );
  }

  set volume(value: number) {
    this.master.gain.value = value;
  }

  /** Corta tudo quando a aba fica escondida. */
  setPaused(paused: boolean): void {
    if (this.steps) void (paused ? this.context.suspend() : this.context.resume());
  }

  play(name: SoundName, gain = 1): void {
    this.start(name, gain, false);
  }

  setSteps(audible: boolean): void {
    this.steps?.gain.setTargetAtTime(audible ? 0.5 : 0, this.context.currentTime, 0.03);
  }

  private loop(name: SoundName, gain: number): GainNode {
    return this.start(name, gain, true);
  }

  private start(name: SoundName, gain: number, loop: boolean): GainNode {
    const source = new AudioBufferSourceNode(this.context, { buffer: this.buffers.get(name), loop });
    const node = new GainNode(this.context, { gain });
    source.connect(node).connect(this.master);
    source.start();
    return node;
  }
}
