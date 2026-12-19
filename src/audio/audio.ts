import { enginePitch, MOTORS } from './engine';
import { LoopSound } from './loopSound';
import { GROUP_NAMES, groupOf, type Mix, type SoundGroup } from './mix';
import { Music } from './music';
import { SHORT_SOUNDS, type LoopName, type Point, type SoundName } from './sounds';

export type { Point, SoundName } from './sounds';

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
const DAY_GAIN = 0.2;
const NIGHT_GAIN = 0.25;
const MUSIC_GAIN = 0.6;
const SKID_GAIN = 0.45;
const ENGINE_REACH = 5;
/** Segundos pra partida sumir dos ouvidos quando a pessoa volta pro menu. */
const HUSH = 0.05;
const SAMPLE_SONG = 'favela';
const NOWHERE: Point = { x: 0, y: 0, z: 0 };

export class GameAudio {
  private readonly context = new AudioContext();
  private readonly master = this.context.createGain();
  /** Tudo que é da partida passa por aqui. Fechado, sobra só o som do menu. */
  private readonly match = new GainNode(this.context, { gain: 0 });
  private readonly groups = Object.fromEntries(GROUP_NAMES.map((group) => [group, this.context.createGain()])) as Record<SoundGroup, GainNode>;
  private readonly buffers = new Map<SoundName, AudioBuffer>();
  private readonly loops = new Map<string, LoopSound | null>();
  private readonly music = new Music(this.context, this.groups.música);
  private steps: GainNode | null = null;
  private hum: GainNode | null = null;
  private humming = false;
  private ears: Point = NOWHERE;
  private day: AudioParam | null = null;
  private crickets: AudioParam | null = null;
  private night = 0;
  private trying: { stop(): void } | null = null;
  private levels: Mix | null = null;

  constructor() {
    // Segura a soma de muitos tiros, que sem isso estoura e chia.
    const limiter = new DynamicsCompressorNode(this.context, { threshold: -10, ratio: 8, attack: 0.002, release: 0.12 });
    for (const group of GROUP_NAMES) this.groups[group].connect(group === 'menu' ? this.master : this.match);
    this.match.connect(this.master);
    this.master.connect(limiter).connect(this.context.destination);
  }

  async load(): Promise<void> {
    await Promise.all(SHORT_SOUNDS.map((name) => this.fetchSound(name)));
  }

  private async fetchSound(name: SoundName): Promise<void> {
    const response = await fetch(`/sounds/${name}.mp3`);
    this.buffers.set(name, await this.context.decodeAudioData(await response.arrayBuffer()));
  }

  /** O navegador só libera som depois de um clique. */
  wake(): void {
    void this.context.resume();
  }

  /** Entrou na partida: abre os sons dela e põe a música do mapa. */
  enterMatch(song: string): void {
    this.wake();
    this.match.gain.setTargetAtTime(1, this.context.currentTime, HUSH);
    this.music.play(song);
    if (this.steps) return;
    this.steps = this.start('steps', { gain: 0 }, true);
    const later = (name: LoopName, begin: () => void) => this.fetchSound(name).then(begin, () => undefined);
    void later('ambience', () => (this.day = this.start('ambience', { gain: DAY_GAIN * (1 - this.night) }, true).gain));
    void later('night', () => (this.crickets = this.start('night', { gain: NIGHT_GAIN * this.night }, true).gain));
  }

  /** Voltou pro menu inicial: nada da partida continua tocando, nem o fim de um som que já tinha começado. */
  leaveMatch(): void {
    this.match.gain.setTargetAtTime(0, this.context.currentTime, HUSH);
    this.music.stop();
    this.hush();
  }

  /** A última volta da corrida pede pressa. */
  hurryMusic(on: boolean): void {
    this.music.hurry(on);
  }

  /** 0 é dia, 1 é noite: passarinho vira grilo. */
  setNight(night: number): void {
    if (night === this.night) return;
    this.night = night;
    this.day?.setTargetAtTime(DAY_GAIN * (1 - night), this.context.currentTime, 0.5);
    this.crickets?.setTargetAtTime(NIGHT_GAIN * night, this.context.currentTime, 0.5);
  }

  set volume(value: number) {
    this.master.gain.value = value;
  }

  set mix(mix: Mix) {
    this.levels = mix;
    for (const group of GROUP_NAMES) this.groups[group].gain.value = mix[group] * (group === 'música' ? MUSIC_GAIN : 1);
  }

  /** Um pedaço do som, pra testar o volume nas opções. Toca por fora da partida, que no menu está calada. */
  async sample(name: SoundName | 'música', ms: number): Promise<void> {
    this.wake();
    this.trying?.stop();
    const group = name === 'música' ? name : groupOf(name);
    const aside = new GainNode(this.context, { gain: (this.levels?.[group] ?? 1) * (name === 'música' ? MUSIC_GAIN : 0.6) });
    aside.connect(this.master);
    if (name === 'música') {
      const music = new Music(this.context, aside);
      music.play(SAMPLE_SONG);
      this.trying = music;
    } else {
      if (!this.buffers.has(name)) await this.fetchSound(name).catch(() => undefined);
      const buffer = this.buffers.get(name);
      if (!buffer) return;
      const source = new AudioBufferSourceNode(this.context, { buffer });
      source.connect(aside);
      source.start();
      this.trying = source;
    }
    const mine = this.trying;
    setTimeout(() => mine.stop(), ms);
  }

  /** Corta tudo quando a aba fica escondida. */
  setPaused(paused: boolean): void {
    if (!this.steps) return;
    void (paused ? this.context.suspend() : this.context.resume());
    if (paused) this.music.pause();
    else this.music.resume();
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

  /** Som contínuo que se mexe pelo mapa. Baixa na primeira vez que precisa tocar. */
  private setLoop(key: string, name: LoopName, gain: number, pitch: number, at: Point, reach: number): void {
    const loop = this.loops.get(key);
    if (loop) loop.set(gain, pitch, at);
    if (loop !== undefined || gain === 0) return;
    this.loops.set(key, null);
    const ready = this.buffers.has(name) ? Promise.resolve() : this.fetchSound(name);
    ready.then(() => this.loops.set(key, new LoopSound(this.context, this.buffers.get(name)!, this.groups[groupOf(name)], reach))).catch(() => undefined);
  }

  /** O motor de quem tá aqui e o do carro mais perto. speed null é motor desligado. */
  setEngines(own: number | null, other: { speed: number; at: Point } | null, kart: boolean): void {
    for (const motor of Object.values(MOTORS)) {
      const on = (motor === MOTORS.kart) === kart;
      const turn = (who: string, speed: number | null, at: Point) => this.setLoop(who + motor.sound, motor.sound, on && speed !== null ? motor.gain : 0, enginePitch(speed ?? 0, motor), at, ENGINE_REACH);
      turn('own', own, this.ears);
      turn('other', other?.speed ?? null, other?.at ?? this.ears);
    }
  }

  /** Pneu cantando, de 0 a 1. */
  setSkid(amount: number): void {
    this.setLoop('skid', 'skid', amount * SKID_GAIN, 0.85 + amount * 0.3, this.ears, ENGINE_REACH);
  }

  /** A barulheira do nextbot, vinda de onde ele está. null cala. */
  setNextbot(at: Point | null, gain: number, pitch: number, reach: number): void {
    this.setLoop('nextbot', 'nextbot', at ? gain : 0, pitch, at ?? this.ears, reach);
  }

  /** Pausou: cala o que é contínuo. O jogo religa no próximo quadro. */
  hush(): void {
    this.setSteps(false);
    this.setHum(false);
    this.setEngines(null, null, false);
    this.setSkid(0);
    this.setNextbot(null, 0, 1, 1);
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
