import type { HitEvent, HurtEvent, KillEvent, ShotEvent } from '../combat/events';
import { History } from '../combat/history';
import { Referee, type Fighter } from '../combat/referee';
import type { GameMap, Team } from '../map/types';
import { createWorld } from '../map/world';
import { Interpolation, type RemoteView } from '../net/interpolation';
import {
  MAX_PLAYERS,
  packFlags,
  packHit,
  packHurt,
  packSelf,
  packShot,
  SNAPSHOT_TICKS,
  type Command,
  type Member,
  type Snapshot,
} from '../net/protocol';
import { createCombat, type CombatState, type Shot } from '../sim/combat';
import { COMBAT, TICK, TICK_RATE } from '../sim/config';
import { createPlayer } from '../sim/player';
import { SnackShelf } from '../sim/snacks';
import { stepSoldier } from '../sim/soldier';
import type { PlayerState, World } from '../sim/types';
import { DEFAULT_LOADOUT, type Loadout } from '../sim/weapons';
import { TickClock } from './clock';
import type { LocalInput, Session, SessionHooks } from './session';
import { pickSpawn } from './spawns';

/** Folga de entradas por cliente: aceita rajada da rede, mas ninguém anda mais rápido que o relógio. */
const MAX_BUDGET = 12;
const MAX_STEPS_PER_TICK = 4;
const MAX_QUEUE = 40;
const HOST_DELAY = 0.06;

/** Decide as teclas de um boneco de treino. */
export type Brain = (tick: number) => Omit<Command, 'seq'>;

interface Seat {
  member: Member;
  state: PlayerState | null;
  combat: CombatState;
  loadout: Loadout;
  history: History;
  spawnedAt: number;
  shieldUntil: number;
  respawnAt: number;
  /** Tick em que este jogador está vendo os outros. */
  seen: number;
  brain?: Brain;
  yaw: number;
  pitch: number;
  queue: Command[];
  lastSeq: number;
  budget: number;
  respawns: number;
  spawnYaw: number;
}

/** O que aconteceu desde o último snapshot. */
interface Frame {
  shots: ShotEvent[];
  hits: (HitEvent & HurtEvent)[];
}

export interface HostOutput {
  /** Chamado a cada snapshot, com uma função que monta a versão de cada cliente. */
  onSnapshot(forMember: (id: number) => Snapshot | null): void;
  onKill(kill: KillEvent): void;
}

/** A partida de verdade. Roda no navegador do host e decide posição, dano e placar. */
export class HostSession implements Session {
  readonly selfId = 0;
  readonly world: World;
  readonly correction = { x: 0, y: 0, z: 0 };
  before: PlayerState;
  private readonly clock = new TickClock();
  private readonly seats = new Map<number, Seat>();
  private readonly interpolation = new Interpolation(HOST_DELAY);
  private readonly referee: Referee;
  private readonly shelf: SnackShelf;
  private frame: Frame = { shots: [], hits: [] };
  private tickCount = 0;
  private nextId = 1;

  constructor(
    readonly map: GameMap,
    readonly seed: number,
    self: { name: string; character: number },
    private readonly local: LocalInput,
    private readonly hooks: SessionHooks,
    private readonly output: HostOutput = { onSnapshot: () => {}, onKill: () => {} },
    /** No treino, trocar de arma vale sempre na hora. */
    private readonly practice = false,
  ) {
    this.world = createWorld(map);
    this.referee = new Referee(this.world);
    this.shelf = new SnackShelf(map.snacks);
    this.seats.set(0, this.createSeat(0, self.name, self.character));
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

  get combat(): CombatState {
    return this.seats.get(0)!.combat;
  }

  get snacksTaken(): number {
    return this.shelf.taken(this.tickCount);
  }

  get members(): Member[] {
    return [...this.seats.values()].map((seat) => seat.member);
  }

  get isFull(): boolean {
    return this.seats.size >= MAX_PLAYERS;
  }

  private createSeat(id: number, name: string, character: number): Seat {
    const count = (team: Team) => this.members.filter((m) => m.team === team).length;
    const team = count('red') < count('blue') ? 'red' : 'blue';
    return {
      member: { id, name, team, character, verified: false, playing: false, ping: 0, kills: 0, deaths: 0 },
      state: null,
      combat: createCombat(DEFAULT_LOADOUT),
      loadout: DEFAULT_LOADOUT,
      history: new History(),
      spawnedAt: 0,
      shieldUntil: 0,
      respawnAt: 0,
      seen: 0,
      yaw: 0,
      pitch: 0,
      queue: [],
      lastSeq: -1,
      budget: MAX_BUDGET,
      respawns: 0,
      spawnYaw: 0,
    };
  }

  addMember(name: string, character = 0, verified = false): Member {
    const id = this.nextId++;
    const seat = this.createSeat(id, name, character);
    seat.member.verified = verified;
    this.seats.set(id, seat);
    return seat.member;
  }

  addDummy(name: string, team: Team, character: number, brain: Brain): void {
    const seat = this.seats.get(this.addMember(name, character).id)!;
    seat.member.team = team;
    seat.brain = brain;
    this.spawn(seat);
  }

  removeMember(id: number): void {
    this.seats.delete(id);
  }

  /** Leva todo mundo pra um mapa novo, mantendo ids, nomes e times. */
  adopt(previous: HostSession): void {
    this.epoch = previous.epoch + 1;
    this.nextId = previous.nextId;
    this.seats.clear();
    for (const [id, { member, loadout }] of previous.seats) {
      const seat = this.createSeat(id, member.name, member.character);
      seat.member = { ...member, playing: false, kills: 0, deaths: 0 };
      seat.loadout = loadout;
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

  arm(loadout: Loadout): void {
    this.setLoadout(this.selfId, loadout);
  }

  dress(character: number): void {
    this.setCharacter(this.selfId, character);
  }

  setCharacter(id: number, character: number): void {
    const seat = this.seats.get(id);
    if (seat) seat.member.character = character;
  }

  setLoadout(id: number, loadout: Loadout): void {
    const seat = this.seats.get(id);
    if (!seat) return;
    seat.loadout = loadout;
    const inTime = this.practice || this.tickCount - seat.spawnedAt < COMBAT.armoryTime * TICK_RATE;
    if (!seat.state || seat.combat.health <= 0 || !inTime) return;
    const { health, shots } = seat.combat;
    seat.combat = { ...createCombat(loadout), health, shots };
  }

  receive(id: number, commands: readonly Command[], ping: number, seen: number): void {
    const seat = this.seats.get(id);
    if (!seat) return;
    seat.member.ping = ping;
    seat.seen = seen;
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
    const alive = [...this.seats.values()].flatMap(({ state, combat }) =>
      state && state !== seat.state && combat.health > 0 ? [state] : [],
    );
    const spawn = pickSpawn(this.map, seat.member.team, alive);
    seat.state = createPlayer(spawn.x, spawn.y, spawn.z);
    seat.yaw = seat.spawnYaw = spawn.yaw;
    seat.respawns++;
    seat.combat = { ...createCombat(seat.loadout), shots: seat.combat.shots };
    seat.history.clear();
    seat.spawnedAt = this.tickCount;
    seat.shieldUntil = this.tickCount + COMBAT.spawnShield * TICK_RATE;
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
      if (seat.brain) seat.queue.push({ seq: this.tickCount, ...seat.brain(this.tickCount) });
      if (seat.member.id === 0) this.stepLocal(seat, seat.state);
      else this.stepRemote(seat, seat.state);
      seat.combat.health = this.shelf.eat(seat.state, seat.combat.health, this.tickCount);
      seat.history.record(this.tickCount, seat.state);
      const gone = seat.combat.health <= 0 && this.tickCount >= seat.respawnAt;
      if (gone || seat.state.y < this.map.voidY) this.spawn(seat);
    }
    if (this.tickCount % SNAPSHOT_TICKS !== 0) return;
    const now = this.tickCount * TICK;
    this.interpolation.push(now, now, this.packOthers(0));
    this.output.onSnapshot((id) => this.snapshotFor(id));
    this.frame = { shots: [], hits: [] };
  }

  private stepLocal(seat: Seat, state: PlayerState): void {
    const { input, pitch } = this.local.read();
    seat.yaw = input.yaw;
    seat.pitch = pitch;
    seat.seen = this.tickCount - HOST_DELAY * TICK_RATE;
    this.before = { ...state };
    const shot = stepSoldier(state, seat.combat, input, pitch, this.world);
    if (state.y >= this.map.voidY) this.hooks.onStep(this.before, state);
    if (shot) this.resolve(seat, shot);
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
      const shot = stepSoldier(state, seat.combat, command.input, command.pitch, this.world);
      if (shot) this.resolve(seat, shot);
    }
  }

  private resolve(shooter: Seat, shot: Shot): void {
    shooter.shieldUntil = 0;
    const fighterOf = ({ member, combat, history, shieldUntil }: Seat): Fighter => ({
      id: member.id,
      team: member.team,
      combat,
      history,
      shieldUntil,
    });
    const fighters = [...this.seats.values()].filter((seat) => seat.state).map(fighterOf);
    const verdict = this.referee.judge(fighterOf(shooter), shot, shooter.seen, this.tickCount, fighters);
    this.frame.shots.push(verdict.shot);
    this.frame.hits.push(...verdict.hits);
    this.hooks.onShot(verdict.shot);
    for (const hit of verdict.hits) {
      if (hit.attacker === this.selfId) this.hooks.onHit(hit);
      if (hit.victim === this.selfId) this.hooks.onHurt(hit);
    }
    for (const kill of verdict.kills) {
      shooter.member.kills++;
      const victim = this.seats.get(kill.victim)!;
      victim.member.deaths++;
      victim.respawnAt = this.tickCount + COMBAT.respawnTime * TICK_RATE;
      this.hooks.onKill(kill);
      this.output.onKill(kill);
    }
  }

  private packOthers(except: number): Snapshot['others'] {
    const round = (n: number) => Math.round(n * 1e3) / 1e3;
    return [...this.seats.values()].flatMap(({ member, state, combat, yaw, pitch }): Snapshot['others'] =>
      state && member.id !== except
        ? [[member.id, round(state.x), round(state.y), round(state.z), round(yaw), round(pitch), packFlags(state, combat.health <= 0), combat.loadout[combat.slot]]]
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
      self: seat.state && packSelf(seat.state, seat.combat),
      snacks: this.snacksTaken,
      others: this.packOthers(id),
      shots: this.frame.shots.filter((shot) => shot.shooter !== id).map(packShot),
      hits: this.frame.hits.filter((hit) => hit.attacker === id).map(packHit),
      hurts: this.frame.hits.filter((hit) => hit.victim === id).map(packHurt),
    };
  }

  others(): RemoteView[] {
    return this.interpolation.views((this.tickCount + this.alpha) * TICK);
  }
}
