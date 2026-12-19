import type { ShotSound } from '../sim/weapons';
import { Engine } from './engine';
import { GROUP_NAMES, groupOf, type Mix, type SoundGroup } from './mix';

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
  'bow',
  'explosion',
  'flashbang',
  'launcher',
  'match_over',
  'pickup',
  'rocket',
  'round_over',
  'round_start',
  'smoke',
  'spring',
  'throw',
  'ui_key',
  'break_clay',
  'break_glass',
  'break_plastic',
  'break_snow',
  'break_wood',
  'voice_final',
  'voice_over',
  'voice_tie',
  'sky_beam',
  'sky_rage',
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
export type SoundName = (typeof SOUNDS)[number] | 'ambience' | 'night' | 'radio';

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

const HUM = [60, 120.4, 181];
const HUM_GAIN = 0.07;
const DAY_GAIN = 0.25;
const NIGHT_GAIN = 0.3;

export class GameAudio {
  private readonly context = new AudioContext();
  private readonly master = this.context.createGain();
  private readonly groups = Object.fromEntries(GROUP_NAMES.map((group) => [group, this.context.createGain()])) as Record<SoundGroup, GainNode>;
  private readonly buffers = new Map<SoundName, AudioBuffer>();
  private steps: GainNode | null = null;
  private hum: GainNode | null = null;
  private humming = false;
  private engines: Engine[] | null = null;
  private ears: Point = { x: 0, y: 0, z: 0 };
  private day: AudioParam | null = null;
  private crickets: AudioParam | null = null;
  private night = 0;
  private radios: readonly Point[] = [];
  private playing: GainNode[] = [];
  private trying: GainNode | null = null;

  constructor() {
    // Segura a soma de muitos tiros, que sem isso estoura e chia.
    const limiter = new DynamicsCompressorNode(this.context, { threshold: -10, ratio: 8, attack: 0.002, release: 0.12 });
    for (const group of GROUP_NAMES) this.groups[group].connect(this.master);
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
    // Os sons longos só baixam depois que o jogo já abriu.
    const later = (name: SoundName, begin: () => void) => this.fetchSound(name).then(begin, () => undefined);
    void later('ambience', () => (this.day = this.start('ambience', { gain: DAY_GAIN * (1 - this.night) }, true).gain));
    void later('night', () => (this.crickets = this.start('night', { gain: NIGHT_GAIN * this.night }, true).gain));
    void later('radio', () => this.setRadios(this.radios));
  }

  /** 0 é dia, 1 é noite: passarinho vira grilo. */
  setNight(night: number): void {
    if (night === this.night) return;
    this.night = night;
    this.day?.setTargetAtTime(DAY_GAIN * (1 - night), this.context.currentTime, 0.5);
    this.crickets?.setTargetAtTime(NIGHT_GAIN * night, this.context.currentTime, 0.5);
  }

  /** Radinhos tocando parados no mapa. */
  setRadios(radios: readonly Point[]): void {
    this.radios = radios;
    for (const node of this.playing) node.disconnect();
    this.playing = this.buffers.has('radio') ? radios.map((at) => this.start('radio', { gain: 0.5, at, reach: 1.6 }, true)) : [];
  }

  set volume(value: number) {
    this.master.gain.value = value;
  }

  set mix(mix: Mix) {
    for (const group of GROUP_NAMES) this.groups[group].gain.value = mix[group];
  }

  /** Um pedaço do som, pra testar o volume nas opções. Os contínuos baixam na primeira vez. */
  async sample(name: SoundName, ms: number): Promise<void> {
    this.wake();
    if (!this.buffers.has(name)) await this.fetchSound(name).catch(() => undefined);
    if (!this.buffers.has(name)) return;
    this.trying?.disconnect();
    const node = this.start(name, { gain: 0.6 }, false);
    this.trying = node;
    setTimeout(() => node.disconnect(), ms);
  }

  /** Corta tudo quando a aba fica escondida. */
  setPaused(paused: boolean): void {
    if (this.steps) void (paused ? this.context.suspend() : this.context.resume());
  }

  /** Onde o jogador está e pra onde olha, pro som vir do lado certo. */
  listen(at: Point, yaw: number): void {
    this.ears = { x: at.x, y: at.y, z: at.z };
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

  /** O motor de quem tá aqui e o do carro mais perto. speed null é motor desligado. */
  setEngines(own: number | null, other: { speed: number; at: Point } | null, toy: boolean): void {
    if (!this.engines && own === null && !other) return;
    this.engines ??= [0, 1].map(() => new Engine(this.context, this.groups.objetos));
    this.engines[0].set(own, this.ears, toy);
    this.engines[1].set(other?.speed ?? null, other?.at ?? this.ears, toy);
  }

  /** Pausou: cala o que é contínuo. O jogo religa no próximo quadro. */
  hush(): void {
    this.setSteps(false);
    this.setHum(false);
    this.setEngines(null, null, false);
  }

  /** Zumbido de lâmpada velha, feito na hora. */
  setHum(on: boolean): void {
    if (!this.hum) {
      if (!on) return;
      this.hum = new GainNode(this.context, { gain: 0 });
      const muffled = new BiquadFilterNode(this.context, { type: 'bandpass', frequency: 240, Q: 1.2 });
      for (const frequency of HUM) {
        const wave = new OscillatorNode(this.context, { type: 'sawtooth', frequency });
        wave.connect(muffled);
        wave.start();
      }
      muffled.connect(this.hum).connect(this.groups.ambiente);
    }
    if (on === this.humming) return;
    this.humming = on;
    this.hum.gain.setTargetAtTime(on ? HUM_GAIN : 0, this.context.currentTime, 0.4);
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
      node.connect(panner).connect(this.groups[groupOf(name)]);
    } else {
      node.connect(this.groups[groupOf(name)]);
    }
    source.start();
    return node;
  }
}
