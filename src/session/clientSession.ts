import type { GameMap } from '../map/types';
import { createWorld } from '../map/world';
import { Interpolation, type RemoteView } from '../net/interpolation';
import { packCommand, SNAPSHOT_TICKS, unpackState, type Command, type CommandMessage, type Member, type Snapshot } from '../net/protocol';
import { TICK } from '../sim/config';
import { createPlayer, stepPlayer } from '../sim/player';
import type { PlayerState, World } from '../sim/types';
import { TickClock } from './clock';
import type { LocalInput, Session, SessionHooks } from './session';
import { pickSpawn } from './spawns';

const DELAY = 0.1;
/** Quantas entradas repetir em cada pacote, pra cobrir os que se perdem. */
const RESEND = 12;
const MAX_PENDING = 120;
/** Correção maior que isto não é suavizada: a câmera vai direto. */
const SNAP_DISTANCE = 1.5;
const EASE = 12;

/**
 * A partida vista por um convidado. O jogador daqui anda na hora; quando chega a
 * posição do host, volta pra ela e refaz as entradas que o host ainda não viu.
 */
export class ClientSession implements Session {
  readonly world: World;
  readonly correction = { x: 0, y: 0, z: 0 };
  members: Member[];
  player: PlayerState;
  before: PlayerState;
  ping = 0;
  private readonly clock = new TickClock();
  private readonly interpolation = new Interpolation(DELAY);
  private pending: (Command & { sentAt: number })[] = [];
  private seq = 0;
  private newestTick = -1;
  private respawns = 0;
  private entered = false;

  constructor(
    readonly map: GameMap,
    readonly seed: number,
    readonly epoch: number,
    readonly selfId: number,
    members: Member[],
    private readonly local: LocalInput,
    private readonly hooks: SessionHooks,
    private readonly send: (message: CommandMessage) => void,
    private readonly now: () => number = () => performance.now() / 1000,
  ) {
    this.members = members;
    this.world = createWorld(map);
    const team = members.find((m) => m.id === selfId)?.team ?? 'blue';
    const spawn = pickSpawn(map, team, []);
    this.player = createPlayer(spawn.x, spawn.y, spawn.z);
    this.before = { ...this.player };
  }

  get alpha(): number {
    return this.clock.alpha;
  }

  enter(): void {
    this.entered = true;
  }

  advance(dt: number): void {
    const ease = Math.exp(-EASE * dt);
    this.correction.x *= ease;
    this.correction.y *= ease;
    this.correction.z *= ease;
    if (this.entered) this.clock.run(dt, () => this.tick());
  }

  private tick(): void {
    const command = { seq: this.seq++, ...this.local.read(), sentAt: this.now() };
    this.pending.push(command);
    if (this.pending.length > MAX_PENDING) this.pending.shift();
    // Antes do primeiro snapshot com posição, só avisa que entrou.
    if (this.respawns > 0) {
      this.before = { ...this.player };
      stepPlayer(this.player, command.input, this.world, TICK);
      this.hooks.onStep(this.before, this.player);
    }
    if (this.seq % SNAPSHOT_TICKS === 0) {
      this.send({ epoch: this.epoch, ping: this.ping, commands: this.pending.slice(-RESEND).map(packCommand) });
    }
  }

  receive(snapshot: Snapshot): void {
    if (snapshot.epoch !== this.epoch || snapshot.tick <= this.newestTick) return;
    this.newestTick = snapshot.tick;
    const now = this.now();
    this.interpolation.push(snapshot.tick * TICK, now, snapshot.others);
    if (!snapshot.self) return;

    const acked = this.pending.find((command) => command.seq === snapshot.ack);
    if (acked) this.ping += ((now - acked.sentAt) * 1000 - this.ping) * 0.1;
    this.pending = this.pending.filter((command) => command.seq > snapshot.ack);

    const predicted = this.player;
    this.player = unpackState(snapshot.self);
    this.before = { ...this.player };
    for (const command of this.pending) {
      this.before = { ...this.player };
      stepPlayer(this.player, command.input, this.world, TICK);
    }
    const [respawns, yaw] = snapshot.respawn;
    if (respawns !== this.respawns) {
      this.respawns = respawns;
      Object.assign(this.correction, { x: 0, y: 0, z: 0 });
      this.hooks.onRespawn(yaw);
      return;
    }
    const error = { x: predicted.x - this.player.x, y: predicted.y - this.player.y, z: predicted.z - this.player.z };
    if (Math.hypot(error.x, error.y, error.z) > SNAP_DISTANCE) {
      Object.assign(this.correction, { x: 0, y: 0, z: 0 });
      return;
    }
    this.correction.x += error.x;
    this.correction.y += error.y;
    this.correction.z += error.z;
  }

  others(): RemoteView[] {
    return this.interpolation.views(this.now());
  }
}
