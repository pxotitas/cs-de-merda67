const FADE = 0.5;
const LAST_LAP_PITCH = 1.12;

/** A música do mapa. Toca enquanto baixa, pra ninguém esperar, e só existe uma por vez. */
export class Music {
  private readonly tag = new Audio();
  private readonly fade: GainNode;
  private song: string | null = null;
  private stopping: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly context: AudioContext, output: AudioNode) {
    this.fade = new GainNode(context, { gain: 0 });
    this.tag.loop = true;
    // Acelerar sem corrigir o tom é o que dá a pressa da última volta.
    this.tag.preservesPitch = false;
    new MediaElementAudioSourceNode(context, { mediaElement: this.tag }).connect(this.fade).connect(output);
  }

  play(song: string): void {
    clearTimeout(this.stopping);
    if (song !== this.song) {
      this.song = song;
      this.tag.src = `/music/${song}.mp3`;
      this.hurry(false);
    }
    this.resume();
    this.fade.gain.setTargetAtTime(1, this.context.currentTime, FADE);
  }

  stop(): void {
    this.fade.gain.setTargetAtTime(0, this.context.currentTime, FADE / 4);
    clearTimeout(this.stopping);
    this.stopping = setTimeout(() => this.tag.pause(), FADE * 1000);
    this.song = null;
  }

  hurry(on: boolean): void {
    this.tag.playbackRate = this.tag.defaultPlaybackRate = on ? LAST_LAP_PITCH : 1;
  }

  pause(): void {
    this.tag.pause();
  }

  /** Sem rede ou sem clique ainda, o jogo segue sem música. */
  resume(): void {
    if (this.song) this.tag.play().catch(() => undefined);
  }
}
