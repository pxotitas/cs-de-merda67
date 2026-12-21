import { isMouseLocked } from '../browser/mouse';
import { quantizeAngle, quantizeYaw } from '../net/protocol';
import type { LocalInput } from '../session/session';
import type { Slot } from '../sim/weapons';
import { ACTION_NAMES, defaultBindings, type Action, type Bindings } from './bindings';
import { DEFAULT_ORDER, type HotbarOrder } from './hotbar';

const MAX_PITCH = Math.PI / 2 - 0.02;
const RADIANS_PER_PIXEL = 0.0022;
/** O dedo tem bem menos espaço que o mouse. */
const RADIANS_PER_DRAG = 0.0062;
const SETTLE_MS = 120;
/** Apertar o pulo um pouco antes de cair ainda vale (em ticks). */
const JUMP_BUFFER = 7;
const AIM_TICKS = 4;
const SLOTS: readonly Action[] = ['slot1', 'slot2', 'slot3', 'slot4', 'slot5'];
/** Teclas que vão direto num tipo de arma, sem ligar pra ordem da barra. */
const DIRECT: readonly [Action, Slot][] = [['grenade', 3], ['gadget', 4]];
/** Atalhos do navegador na busca rápida do Firefox: o jogo engole mesmo sem usar. */
const SWALLOWED = new Set(['Slash', 'Quote']);

/** Teclado, mouse e toque. Correr liga e desliga com um toque, então o Ctrl não fica segurado junto do W. */
export class Controls implements LocalInput {
  readonly look = { yaw: 0, pitch: 0 };
  /** Quando a mira mexeu pela última vez. */
  lookedAt = 0;
  sensitivity = 1;
  touchSensitivity = 1;
  /** Freio da mira do toque em cima de um inimigo. 1 é sem freio. */
  grip = 1;
  /** Alavanca empurrada até o fim. */
  running = false;
  /** Começou ou parou de jogar. */
  onPlaying = () => {};
  private touching = false;
  /** Com uma tela por cima da partida: o mouse fica solto, e o jogo continua valendo. */
  private browsing = false;
  private told = false;
  /** Aproximação da luneta: a mira fica mais lenta na mesma medida. */
  zoom = 1;
  /** Câmera de frente pro rosto: subir a mira baixa a câmera, então o mouse troca de sentido. */
  selfie = false;
  /** Quanto o tiro entorta em terceira pessoa, pra bater onde a cruz está. Só vale atirando. */
  aim: { yaw: number; pitch: number } = { yaw: 0, pitch: 0 };
  private firedTicks = 0;
  /** Corrida ligada. Desliga sozinha ao parar de andar ou ficar sem fôlego. */
  sprint = false;
  onArsenal = () => {};
  onDrop = () => {};
  onCamera = () => {};
  onChat: (team: boolean) => void = () => {};
  /** Apertou atirar (1) ou mirar (-1). Morto, troca quem está assistindo. */
  onClick: (way: 1 | -1) => void = () => {};
  /** Escrevendo no chat: as teclas são da caixa de texto. */
  private typing = false;
  private readonly actions = new Map<string, Action>();
  /** Teclas apertadas agora. Duas teclas podem fazer a mesma coisa. */
  private readonly keys = new Set<string>();
  /** O que foi apertado desde o último tick, pra clique rápido não se perder entre dois ticks. */
  private readonly pressed = new Set<Action>();
  private lockedAt = 0;
  private jumpTicks = 0;
  private slot: Slot = 0;
  private lastSlot: Slot = 1;
  order: HotbarOrder = DEFAULT_ORDER;

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.bind(defaultBindings());
    addEventListener('keydown', (e) => {
      if (!this.playing || this.typing || e.metaKey) return;
      if (!this.actions.has(e.code) && !SWALLOWED.has(e.code)) return;
      e.preventDefault();
      if (!e.repeat) this.press(e.code);
    });
    addEventListener('keyup', (e) => this.keys.delete(e.code));
    document.addEventListener('mousedown', (e) => {
      if (!this.locked) return;
      // Sem isto o clique tiraria o foco da caixa de texto.
      if (this.typing) e.preventDefault();
      else this.press(`mouse${e.button}`);
    });
    document.addEventListener('mouseup', (e) => this.keys.delete(`mouse${e.button}`));
    document.addEventListener('contextmenu', (e) => {
      if (this.locked) e.preventDefault();
    });
    addEventListener('blur', () => this.release());
    document.addEventListener('pointerlockchange', () => {
      this.release();
      this.lockedAt = performance.now();
      this.tell();
    });
    document.addEventListener('wheel', () => {
      if (!this.locked || this.typing) return;
      this.press('wheel');
      this.keys.delete('wheel');
    });
    document.addEventListener('mousemove', (e) => {
      if (!this.locked) return;
      // Logo depois de travar o mouse, o navegador pode mandar um salto enorme.
      if (performance.now() - this.lockedAt < SETTLE_MS) return;
      this.turn(e.movementX, e.movementY, RADIANS_PER_PIXEL * this.sensitivity);
    });
  }

  private turn(x: number, y: number, speed: number): void {
    const scale = speed / this.zoom;
    if (x !== 0 || y !== 0) this.lookedAt = performance.now();
    this.look.yaw -= x * scale;
    this.look.pitch = Math.min(MAX_PITCH, Math.max(-MAX_PITCH, this.look.pitch - y * scale * (this.selfie ? -1 : 1)));
  }

  /** Dedo arrastando a mira, em pixels. */
  drag(x: number, y: number): void {
    this.turn(x, y, RADIANS_PER_DRAG * this.sensitivity * this.touchSensitivity * this.grip);
  }

  /** Aperta um botão da tela, e segura até o `lift`. */
  push(action: Action): void {
    if (this.playing && !this.typing) this.press(`touch:${action}`);
  }

  lift(action: Action): void {
    this.keys.delete(`touch:${action}`);
  }

  /** No toque não existe trava de mouse: quem diz que está jogando é isto. */
  startTouch(): void {
    this.setTouching(true);
  }

  pause(): void {
    this.browsing = false;
    if (this.locked) document.exitPointerLock();
    this.setTouching(false);
    this.tell();
  }

  private setTouching(on: boolean): void {
    if (on === this.touching) return;
    this.touching = on;
    this.release();
    this.tell();
  }

  browse(on: boolean): void {
    this.browsing = on;
    this.release();
    if (on && this.locked) document.exitPointerLock();
    this.tell();
  }

  private tell(): void {
    if (this.playing === this.told) return;
    this.told = this.playing;
    this.onPlaying();
  }

  bind(bindings: Bindings): void {
    this.actions.clear();
    for (const action of ACTION_NAMES) for (const key of [...bindings[action], `touch:${action}`]) this.actions.set(key, action);
    this.release();
  }

  isBound(action: Action, code: string): boolean {
    return this.actions.get(code) === action;
  }

  private press(code: string): void {
    const action = this.actions.get(code);
    if (!action) return;
    this.keys.add(code);
    this.pressed.add(action);
    if (action === 'jump') this.jumpTicks = JUMP_BUFFER;
    if (action === 'sprint') this.sprint = !this.sprint;
    if (action === 'camera') this.onCamera();
    if (action === 'arsenal') this.onArsenal();
    if (action === 'drop') this.onDrop();
    if (action === 'chat' || action === 'teamChat') this.onChat(action === 'teamChat');
    if (action === 'fire' || action === 'aim') this.onClick(action === 'fire' ? 1 : -1);
  }

  private holds(action: Action): boolean {
    for (const key of this.keys) if (this.actions.get(key) === action) return true;
    return false;
  }

  setTyping(typing: boolean): void {
    this.typing = typing;
    this.release();
  }

  private release(): void {
    this.keys.clear();
    this.pressed.clear();
  }

  get playing(): boolean {
    return this.locked || this.touching || this.browsing;
  }

  private get locked(): boolean {
    return isMouseLocked(this.canvas);
  }

  get scoreboard(): boolean {
    return this.holds('scoreboard');
  }

  /** Conta qual arma está na mão, pro Q saber qual era a anterior. */
  holding(slot: Slot): void {
    if (slot === this.slot) return;
    this.lastSlot = this.slot;
    this.slot = slot;
  }

  private takeSlot(): number {
    if (this.pressed.has('lastWeapon')) return this.lastSlot + 1;
    for (const [action, slot] of DIRECT) if (this.pressed.has(action)) return slot + 1;
    const place = SLOTS.findIndex((action) => this.pressed.has(action));
    return place < 0 ? 0 : this.order[place] + 1;
  }

  read(): ReturnType<LocalInput['read']> {
    const held = (action: Action) => this.holds(action) || this.pressed.has(action);
    const axis = (positive: Action, negative: Action) => Number(this.holds(positive)) - Number(this.holds(negative));
    const jump = this.holds('jump') || this.jumpTicks > 0;
    this.jumpTicks = Math.max(0, this.jumpTicks - 1);
    const fire = held('fire');
    const walk = this.holds('walk');
    if (this.running) this.sprint = true;
    if (!this.holds('forward') || walk || fire) this.sprint = false;
    // O arco sai ao soltar o botão, então o desvio dura um pouco mais que o clique.
    this.firedTicks = fire ? AIM_TICKS : Math.max(0, this.firedTicks - 1);
    const bend = this.firedTicks > 0 ? this.aim : { yaw: 0, pitch: 0 };
    const command = {
      pitch: quantizeAngle(this.look.pitch + bend.pitch),
      input: {
        forward: axis('forward', 'back'),
        right: axis('right', 'left'),
        yaw: quantizeYaw(this.look.yaw + bend.yaw),
        jump,
        crouch: this.holds('crouch'),
        walk,
        sprint: this.sprint,
        fire,
        alt: held('aim'),
        reload: this.pressed.has('reload'),
        use: held('use'),
        slot: this.takeSlot(),
      },
    };
    this.pressed.clear();
    return command;
  }
}
