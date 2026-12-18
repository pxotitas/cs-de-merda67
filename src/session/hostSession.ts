import type { GameMap, Team } from '../map/types';
import { createWorld } from '../map/world';
import { Interpolation, type RemoteView } from '../net/interpolation';
import { MAX_PLAYERS, packFlags, packState, SNAPSHOT_TICKS, type Command, type Member, type Snapshot } from '../net/protocol';
import { TICK } from '../sim/config';
import { createPlayer, stepPlayer } from '../sim/player';
import type { PlayerState, World } from '../sim/types';
import { TickClock } from './clock';
import type { LocalInput, Session, SessionHooks } from './session';
import { pickSpawn } from './spawns';

/** Folga de entradas por cliente: aceita rajada da rede, mas ninguém anda mais rápido que o relógio. */
const MAX_BUDGET = 12;
const MAX_STEPS_PER_TICK = 4;
const MAX_QUEUE = 40;
const HOST_DELAY = 0.06;

interface Seat {
  member: Member;
  state: PlayerState | null;
  yaw: number;
  pitch: number;
  queue: Command[];
  lastSeq: number;
  budget: number;
  respawns: number;
  spawnYaw: number;
}

/** A partida de verdade. Roda no navegador do host e decide a posição de todo mundo. */
export class HostSession implements Session {
  readonly selfId = 0;
  readonly world: World;
  readonly correction = { x: 0, y: 0, z: 0 };
  before: PlayerState;
  private readonly clock = new TickClock();
  private readonly seats = new Map<number, Seat>();
  private readonly interpolation = new Interpolation(HOST_DELAY);
  private tickCount = 0;
  private nextId = 1;

  constructor(
    readonly map: GameMap,
    readonly seed: number,
    name: string,
    private readonly local: LocalInput,
    private readonly hooks: SessionHooks,
    /** Chamado a cada snapshot, com uma função que monta a versão de cada cliente. */
    private readonly onSnapshot: (forMember: (id: number) => Snapshot | null) => void = () => {},
  ) {
    this.world = createWorld(map);
    this.seats.set(0, this.createSeat(0, name));
    const spawn = pickSpawn(map, 'blue', []);
    this.before = createPlayer(spawn.x, spawn.y, spawn.z);
  }

  epoch = 0;

  get alpha(): number {
    return this.clock.alpha;
  }

  get player(): PlayerState {
    return this.seats.get(0)!.state ?? this.before;
  }

  get members(): Member[] {
    return [...this.seats.values()].map((seat) => seat.member);
  }

  get isFull(): boolean {
    return this.seats.size >= MAX_PLAYERS;
  }

  private createSeat(id: number, name: string): Seat {
    const count = (team: Team) => this.members.filter((m) => m.team === team).length;
    const team = count('red') < count('blue') ? 'red' : 'blue';
    return {
      member: { id, name, team, playing: false, ping: 0 },
      state: null,
      yaw: 0,
      pitch: 0,
      queue: [],
      lastSeq: -1,
      budget: MAX_BUDGET,
      respawns: 0,
      spawnYaw: 0,
    };
  }

  addMember(name: string): Member {
    const id = this.nextId++;
    const seat = this.createSeat(id, name);
    this.seats.set(id, seat);
    return seat.member;
  }

  removeMember(id: number): void {
    this.seats.delete(id);
  }

  /** Leva todo mundo pra um mapa novo, mantendo ids, nomes e times. */
  adopt(previous: HostSession): void {
    this.epoch = previous.epoch + 1;
    this.nextId = previous.nextId;
    this.seats.clear();
    for (const [id, { member }] of previous.seats) {
      const seat = this.createSeat(id, member.name);
      seat.member = { ...member, playing: false };
      this.seats.set(id, seat);
    }
  }

  /** Troca de time e renasce do outro lado. */
  switchTeam(id: number): void {
    const seat = this.seats.get(id);
    if (!seat) return;
    seat.member.team = seat.member.team === 'blue' ? 'red' : 'blue';
    if (seat.state) this.spawn(seat);
  }

  receive(id: number, commands: readonly Command[], ping: number): void {
    const seat = this.seats.get(id);
    if (!seat) return;
    seat.member.ping = ping;
    for (const command of commands) {
      const newest = seat.queue.at(-1)?.seq ?? seat.lastSeq;
      if (command.seq > newest && seat.queue.length < MAX_QUEUE) seat.queue.push(command);
    }
    if (!seat.state && seat.queue.length > 0) this.spawn(seat);
  }

  enter(): void {
    const seat = this.seats.get(0)!;
    if (!seat.state) this.spawn(seat);
  }

  private spawn(seat: Seat): void {
    const alive = [...this.seats.values()].flatMap(({ state }) => (state && state !== seat.state ? [state] : []));
    const spawn = pickSpawn(this.map, seat.member.team, alive);
    seat.state = createPlayer(spawn.x, spawn.y, spawn.z);
    seat.yaw = seat.spawnYaw = spawn.yaw;
    seat.respawns++;
    seat.member.playing = true;
    if (seat.member.id === 0) {
      this.before = { ...seat.state };
      this.hooks.onRespawn(spawn.yaw);
    }
  }

  advance(dt: number): void {
    this.clock.run(dt, () => this.tick());
  }

  private tick(): void {
    this.tickCount++;
    for (const seat of this.seats.values()) {
      if (!seat.state) continue;
      if (seat.member.id === 0) this.stepLocal(seat, seat.state);
      else this.stepRemote(seat, seat.state);
      if (seat.state.y < this.map.voidY) this.spawn(seat);
    }
    if (this.tickCount % SNAPSHOT_TICKS !== 0) return;
    const now = this.tickCount * TICK;
    this.interpolation.push(now, now, this.packOthers(0));
    this.onSnapshot((id) => this.snapshotFor(id));
  }

  private stepLocal(seat: Seat, state: PlayerState): void {
    const { input, pitch } = this.local.read();
    seat.yaw = input.yaw;
    seat.pitch = pitch;
    this.before = { ...state };
    stepPlayer(state, input, this.world, TICK);
    if (state.y >= this.map.voidY) this.hooks.onStep(this.before, state);
  }

  private stepRemote(seat: Seat, state: PlayerState): void {
    seat.budget = Math.min(MAX_BUDGET, seat.budget + 1);
    for (let i = 0; i < MAX_STEPS_PER_TICK && seat.budget >= 1; i++) {
      const command = seat.queue.shift();
      if (!command) return;
      seat.budget--;
      seat.lastSeq = command.seq;
      seat.yaw = command.input.yaw;
      seat.pitch = command.pitch;
      stepPlayer(state, command.input, this.world, TICK);
    }
  }

  private packOthers(except: number): Snapshot['others'] {
    const round = (n: number) => Math.round(n * 1e3) / 1e3;
    return [...this.seats.values()].flatMap(({ member, state, yaw, pitch }): Snapshot['others'] =>
      state && member.id !== except
        ? [[member.id, round(state.x), round(state.y), round(state.z), round(yaw), round(pitch), packFlags(state)]]
        : [],
    );
  }

  private snapshotFor(id: number): Snapshot | null {
    const seat = this.seats.get(id);
    if (!seat) return null;
    return {
      epoch: this.epoch,
      tick: this.tickCount,
      ack: seat.lastSeq,
      respawn: [seat.respawns, seat.spawnYaw],
      self: seat.state && packState(seat.state),
      others: this.packOthers(id),
    };
  }

  others(): RemoteView[] {
    return this.interpolation.views((this.tickCount + this.alpha) * TICK);
  }
}
