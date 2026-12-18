import type { ShotSound } from '../sim/weapons';

const SOUNDS = [
  'click',
  'death',
  'empty',
  'headshot',
  'heavy',
  'hit',
  'hitmark',
  'impact',
  'jump',
  'knife',
  'land',
  'pistol',
  'reload',
  'rifle',
  'shotgun',
  'silenced',
  'smg',
  'sniper',
  'step',
  'steps',
  'eat',
  'spawn',
  'ui_ask',
  'ui_back',
  'ui_click',
  'ui_confirm',
  'ui_error',
  'ui_hover',
  'ui_open',
  'ui_slide',
  'ui_tab',
  'ui_toggle',
  'kill_1',
  'kill_2',
  'kill_3',
  'kill_4',
  'kill_5',
  'kill_6',
  'kill_7',
  'kill_8',
  'kill_9',
  'voice_fight',
  'voice_loser',
  'weapon_change',
] as const satisfies readonly (ShotSound | string)[];
export type SoundName = (typeof SOUNDS)[number] | 'ambience';

export interface Point {
  x: number;
  y: number;
  z: number;
}

export interface SoundOptions {
  gain?: number;
  pitch?: number;
  /** De onde vem. Sem ele, toca igual nos dois ouvidos. */
  at?: Point;
  /** Distância em que o volume cai pela metade. */
  reach?: number;
}

export class GameAudio {
  private readonly context = new AudioContext();
  private readonly master = this.context.createGain();
  private readonly buffers = new Map<SoundName, AudioBuffer>();
  private steps: GainNode | null = null;

  constructor() {
    // Segura a soma de muitos tiros, que sem isso estoura e chia.
    const limiter = new DynamicsCompressorNode(this.context, { threshold: -10, ratio: 8, attack: 0.002, release: 0.12 });
    this.master.connect(limiter).connect(this.context.destination);
  }

  async load(): Promise<void> {
    await Promise.all(SOUNDS.map((name) => this.fetchSound(name)));
  }

  private async fetchSound(name: SoundName): Promise<void> {
    const response = await fetch(`/sounds/${name}.mp3`);
    this.buffers.set(name, await this.context.decodeAudioData(await response.arrayBuffer()));
  }

  /** O navegador só libera som depois de um clique. */
  wake(): void {
    void this.context.resume();
  }

  /** Começa os sons contínuos da partida. */
  unlock(): void {
    this.wake();
    if (this.steps) return;
    this.steps = this.start('steps', { gain: 0 }, true);
    // O som ambiente é o maior arquivo, então só baixa depois que o jogo já abriu.
    this.fetchSound('ambience').then(
      () => this.start('ambience', { gain: 0.25 }, true),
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

  /** Onde o jogador está e pra onde olha, pro som vir do lado certo. */
  listen(at: Point, yaw: number): void {
    const { listener } = this.context;
    // O Firefox ainda só tem os métodos antigos.
    if (!listener.positionX) {
      listener.setPosition(at.x, at.y, at.z);
      listener.setOrientation(-Math.sin(yaw), 0, -Math.cos(yaw), 0, 1, 0);
      return;
    }
    listener.positionX.value = at.x;
    listener.positionY.value = at.y;
    listener.positionZ.value = at.z;
    listener.forwardX.value = -Math.sin(yaw);
    listener.forwardZ.value = -Math.cos(yaw);
  }

  play(name: SoundName, options: SoundOptions = {}): void {
    if (this.context.state !== 'running' || !this.buffers.has(name)) return;
    this.start(name, options, false);
  }

  setSteps(audible: boolean): void {
    this.steps?.gain.setTargetAtTime(audible ? 0.5 : 0, this.context.currentTime, 0.03);
  }

  private start(name: SoundName, { gain = 1, pitch = 1, at, reach = 8 }: SoundOptions, loop: boolean): GainNode {
    const source = new AudioBufferSourceNode(this.context, { buffer: this.buffers.get(name), loop, playbackRate: pitch });
    const node = new GainNode(this.context, { gain });
    source.connect(node);
    if (at) {
      const panner = new PannerNode(this.context, {
        panningModel: 'equalpower',
        distanceModel: 'inverse',
        refDistance: reach,
        positionX: at.x,
        positionY: at.y,
        positionZ: at.z,
      });
      node.connect(panner).connect(this.master);
    } else {
      node.connect(this.master);
    }
    source.start();
    return node;
  }
}
