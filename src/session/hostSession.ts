import type { HitEvent, HurtEvent, KillEvent, ShotEvent } from '../combat/events';
import { Arena } from '../combat/arena';
import type { Point } from '../combat/blast';
import type { Handler } from '../combat/bomb';
import { Pets } from '../combat/pets';
import { Garage } from '../combat/garage';
import { leanOf } from '../sim/cabin';
import { Nextbot } from '../combat/nextbot';
import { Roamers } from '../combat/roamers';
import { History } from '../combat/history';
import { Wrath } from '../combat/wrath';
import { Referee, type Fighter, type Verdict } from '../combat/referee';
import { Race } from '../kart/race';
import type { GameMap, Spawn, Team } from '../map/types';
import { createWorld } from '../map/world';
import { packGear } from '../net/gear';
import { Interpolation, type RemoteView } from '../net/interpolation';
import {
  MAX_PLAYERS,
  packFlags,
  packHit,
  packHurt,
  packSelf,
  packShot,
  FEW_GUESTS,
  type Command,
  type Member,
  type Snapshot,
} from '../net/protocol';
import { createCombat, damageOf, type CombatState, type Shot } from '../sim/combat';
import { COMBAT, SHOP, TICK, TICK_RATE } from '../sim/config';
import { isRiding, KART } from '../sim/drive';
import { DRIVE } from '../sim/driveConfig';
import { createPlayer } from '../sim/player';
import { SnackShelf } from '../sim/snacks';
import { stepSoldier } from '../sim/soldier';
import type { PlayerInput, PlayerState, World } from '../sim/types';
import { DEFAULT_LOADOUT, MELEE, weaponIndex, WEAPONS, type Loadout } from '../sim/weapons';
import { TickClock } from './clock';
import { Match, type MatchRules } from './match';
import type { LocalInput, LooseThings, Session, SessionHooks } from './session';
import { bombDamage, Objective } from './objective';
import { Casual, type Deal, type Trooper } from './casual';
import { pickRespawn, pickSpawn } from './spawns';

/** Folga de entradas por cliente: aceita rajada da rede, mas ninguém anda mais rápido que o relógio. */
const MAX_BUDGET = 12;
const MAX_STEPS_PER_TICK = 4;
const MAX_QUEUE = 40;
const HOST_DELAY = 0.06;
/** Por quantos ticks tiro e acerto continuam sendo mandados. */
const REPEAT_TICKS = 8;
/** Quantos respawns lembrar, pra não repetir lugar. */
const RECENT_SPAWNS = 6;
const BOMB_WEAPON = weaponIndex('bombona');
const KART_BOOM = weaponIndex('barril');
const SHREDS = weaponIndex('cacos');
const FISH_WEAPON = weaponIndex('peixada');

/** O que um bot recebe da partida a cada tick. Enxergar através da parede é por conta dele não fazer. */
export interface Surroundings {
  id: number;
  team: Team;
  yaw: number;
  body: PlayerState;
  combat: CombatState;
  map: GameMap;
  world: World;
  snacksTaken: number;
  fighters: readonly Handler[];
}

/** Decide as teclas de um bot. */
export type Brain = (tick: number, around: Surroundings) => Omit<Command, 'seq'>;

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
  /** Segurando a tecla de usar. */
  using: boolean;
  /** Atirando, e dando ré: no kart é o que solta o item, e pra que lado. */
  firing: boolean;
  backing: boolean;
}

/** O que aconteceu entre dois envios. */
interface Frame {
  tick: number;
  shots: ShotEvent[];
  hits: (HitEvent & HurtEvent)[];
}

export interface HostOutput {
  /** Chamado a cada snapshot, com uma função que monta a versão de cada cliente. */
  onSnapshot(forMember: (id: number) => Snapshot | null): void;
  onKill(kill: KillEvent): void;
  /** Acabou o último round. Quem manda na sala troca de mapa ou recomeça. */
  onMatchOver?(): void;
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
  private readonly arena: Arena;
  private readonly wrath: Wrath;
  private readonly fish: Pets;
  private readonly garage: Garage;
  private rounds: Match | null;
  private readonly objective: Objective | null;
  /** Loja, dinheiro e armas no chão. */
  private readonly casual: Casual | null;
  private racing: Race | null = null;
  private readonly hunter: Nextbot;
  private readonly roamers: Roamers;
  private roundStart = 0;
  private frame: Frame = { tick: 0, shots: [], hits: [] };
  /** Os últimos envios com novidade, repetidos caso um se perca. */
  private recent: Frame[] = [];
  private sentAt = 0;
  private tickCount = 0;
  private nextId = 1;
  private recentSpawns: Spawn[] = [];

  constructor(
    readonly map: GameMap,
    readonly seed: number,
    self: { name: string; character: number },
    private readonly local: LocalInput,
    private readonly hooks: SessionHooks,
    private readonly output: HostOutput = { onSnapshot: () => {}, onKill: () => {} },
    /** No treino, trocar de arma vale sempre na hora. */
    private readonly practice = false,
    private readonly rules: MatchRules | null = null,
  ) {
    this.world = createWorld(map);
    this.referee = new Referee(this.world);
    this.shelf = new SnackShelf(map.snacks);
    this.arena = new Arena(map, this.world, this.referee);
    this.wrath = new Wrath(map, this.referee);
    this.fish = new Pets(map, this.world);
    this.garage = new Garage(map, this.world);
    this.hunter = new Nextbot(map, this.world, seed);
    this.roamers = new Roamers(map, this.world);
    this.arena.onBlast = (weapon, at) => {
      hooks.onBlast({ weapon, ...at });
      const { projectile, damage } = WEAPONS[weapon];
      if (damage > 0 && projectile && projectile.push > 0) this.garage.blast(at, projectile.radius, damage);
      if (projectile?.effect === 'blast') this.fry(this.fish.blast(at, projectile.radius, this.tickCount));
    };
    const shooting = rules?.mode === 'kart' ? null : rules;
    this.rounds = shooting && new Match(shooting);
    this.objective = shooting && new Objective(shooting.mode, map, this.world, this.rounds!.attackers);
    this.casual = rules?.mode === 'casual' ? new Casual(map, this.world) : null;
    this.casual?.open(this.rounds!.attackers, 0, true);
    if (this.casual) this.world.held = true;
    if (rules?.mode === 'kart' && this.world.track) this.startRace();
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

  get loose(): LooseThings {
    return { ...this.arena.pack(), wrath: this.wrath.view };
  }

  get match(): Snapshot['match'] {
    return this.rounds?.view(this.tickCount) ?? null;
  }

  get bomb(): Snapshot['bomb'] {
    return this.objective?.viewFor(this.seats.get(0)!.member.team, this.tickCount) ?? null;
  }

  get shop(): Snapshot['shop'] {
    return this.shopFor(this.seats.get(0)!);
  }

  get guns(): Snapshot['guns'] {
    return this.casual?.guns.pack() ?? [];
  }

  get flags(): Snapshot['flags'] {
    return this.objective?.flagsView(this.tickCount) ?? null;
  }

  get nextbot(): Snapshot['nextbot'] {
    return this.hunter.view(this.tickCount);
  }

  get strollers(): Snapshot['strollers'] {
    return this.roamers.view();
  }

  get race(): Snapshot['race'] {
    return this.racing?.view(this.tickCount) ?? null;
  }

  get pets(): Snapshot['pets'] {
    return this.racing ? [] : this.fish.pack();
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
      using: false,
      firing: false,
      backing: false,
    };
  }

  addMember(name: string, character = 0, verified = false): Member {
    const id = this.nextId++;
    const seat = this.createSeat(id, name, character);
    seat.member.verified = verified;
    this.seats.set(id, seat);
    return seat.member;
  }

  addDummy(name: string, team: Team, character: number, brain: Brain, loadout: Loadout = DEFAULT_LOADOUT): void {
    const seat = this.seats.get(this.addMember(name, character).id)!;
    seat.member.team = team;
    seat.loadout = loadout;
    seat.brain = brain;
    this.spawn(seat);
  }

  removeMember(id: number): void {
    this.garage.follow(id, null, this.tickCount);
    this.racing?.leave(id);
    this.casual?.forget(id);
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
    this.casual?.forget(id);
    if (seat.state) this.join(seat);
  }

  arm(loadout: Loadout): void {
    this.setLoadout(this.selfId, loadout);
  }

  trade(deal: Deal, item: number): void {
    this.tradeFor(this.selfId, deal, item);
  }

  /** Alguém quer comprar, devolver ou largar. */
  tradeFor(id: number, deal: Deal, item: number): void {
    const seat = this.seats.get(id);
    if (!seat?.state || !this.casual) return;
    const who = this.trooperOf(seat, seat.state);
    if (this.casual.trade(deal, item, who, this.tickCount) || deal !== 'drop' || who.combat.health <= 0) return;
    // De mão vazia, larga a bombona.
    const { x, y, z } = who.body;
    this.objective!.releaseBomb(id, { x: x - Math.sin(who.yaw) * SHOP.toss, y, z: z - Math.cos(who.yaw) * SHOP.toss }, this.tickCount);
  }

  private trooperOf({ member: { id, team }, combat, yaw, using }: Seat, body: PlayerState): Trooper {
    return { id, team, combat, body, yaw, using };
  }

  private shopFor(seat: Seat): Snapshot['shop'] {
    if (!this.casual || !seat.state) return null;
    const { team } = seat.member;
    const allies = this.members.filter((member) => member.team === team).map(({ id }) => id);
    return this.casual.view(this.trooperOf(seat, seat.state), allies, this.tickCount);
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
    if (this.casual || this.objective?.loadoutOf(id)) return;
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
    if (!seat.state && seat.queue.length > 0) this.join(seat);
  }

  enter(): void {
    const seat = this.seats.get(0)!;
    if (!seat.state) this.spawn(seat);
  }

  /** Entrou ou trocou de time com o round já andando: no modo sem respawn, assiste até o próximo. */
  private join(seat: Seat): void {
    const inPlay = (team: Team) => [...this.seats.values()].some((other) => other !== seat && other.state && other.member.team === team);
    const late = this.rounds !== null && !this.rounds.respawns && this.rounds.playing && this.tickCount - this.roundStart > COMBAT.armoryTime * TICK_RATE;
    const bench = late && inPlay('blue') && inPlay('red');
    this.spawn(seat);
    if (!bench) return;
    seat.combat.health = 0;
    seat.respawnAt = Infinity;
  }

  private placeFor(seat: Seat, midRound: boolean): Spawn {
    if (this.racing) return this.racing.enlist(seat.member.id);
    const team = this.casual?.sideOf(seat.member.team) ?? seat.member.team;
    const alive = [...this.seats.values()].filter((other) => other !== seat && other.state && other.combat.health > 0);
    const bodies = (list: readonly Seat[]) => list.map(({ state }) => state!);
    if (!midRound) return pickSpawn(this.map, team, bodies(alive), this.world.parked);
    const spawn = pickRespawn(this.map, team, {
      world: this.world,
      enemies: bodies(alive.filter(({ member }) => member.team !== team)),
      friends: bodies(alive.filter(({ member }) => member.team === team)),
      recent: this.recentSpawns,
      // Com bandeira pra defender, cada time volta na sua metade.
      wholeMap: this.rules?.mode !== 'rouba-bandeira',
      random: Math.random,
    });
    this.recentSpawns = [spawn, ...this.recentSpawns].slice(0, RECENT_SPAWNS);
    return spawn;
  }

  /** midRound: os outros já estão espalhados pelo mapa, então nasce escondido. kept: o que sobreviveu do round passado. */
  private spawn(seat: Seat, midRound = false, kept: CombatState | null = null): void {
    const spawn = this.placeFor(seat, midRound);
    seat.state = createPlayer(spawn.x, spawn.y, spawn.z);
    if (this.racing) Object.assign(seat.state, { y: spawn.y + DRIVE.kartSeat, ride: KART, heading: spawn.yaw, crouched: true });
    this.garage.follow(seat.member.id, seat.state, this.tickCount);
    seat.yaw = seat.spawnYaw = spawn.yaw;
    seat.respawns++;
    const armed = this.casual?.outfit(seat.member.id, seat.loadout[MELEE], kept) ?? createCombat(this.objective?.loadoutOf(seat.member.id) ?? seat.loadout);
    seat.combat = { ...armed, shots: seat.combat.shots };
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
    this.publish();
  }

  private tick(): void {
    this.tickCount++;
    for (const seat of this.seats.values()) {
      if (!seat.state) continue;
      if (seat.brain) this.consult(seat, seat.brain, seat.state);
      if (seat.member.id === 0) this.stepLocal(seat, seat.state);
      else this.stepRemote(seat, seat.state);
      this.garage.follow(seat.member.id, seat.state, this.tickCount);
      seat.combat.health = this.shelf.eat(seat.state, seat.combat.health, this.tickCount);
      seat.history.record(this.tickCount, seat.state);
      const gone = seat.combat.health <= 0 && this.tickCount >= seat.respawnAt;
      if (gone || seat.state.y < this.map.voidY) this.fellOrReturned(seat, gone);
    }
    this.garage.carry(this.fighters(), this.tickCount);
    for (const { at, driver, way } of this.garage.noses(this.fighters())) this.arena.ram(at, driver, this.tickCount, way);
    this.settle(this.garage.step(this.tickCount, this.fighters(), this.referee));
    this.settle(this.arena.step(this.tickCount, this.fighters()));
    if (this.racing) this.stepRace(this.racing);
    else {
      this.settle(this.wrath.step(this.tickCount, this.fighters()));
      this.fish.step(this.tickCount, this.handlers());
      this.settle(this.roamers.step(this.tickCount, this.fighters(), this.referee));
      this.settle(this.hunter.step(this.tickCount, this.fighters(), this.referee));
      this.stepMatch();
    }
    const now = this.tickCount * TICK;
    this.interpolation.push(now, now, this.packOthers(0));
  }

  /** Bot vê o agora: não tem rede no meio. */
  private consult(seat: Seat, brain: Brain, body: PlayerState): void {
    const { member: { id, team }, yaw, combat } = seat;
    seat.seen = this.tickCount;
    seat.queue.push({
      seq: this.tickCount,
      ...brain(this.tickCount, { id, team, yaw, body, combat, map: this.map, world: this.world, snacksTaken: this.snacksTaken, fighters: this.handlers() }),
    });
  }

  /** Um envio por quadro no máximo: dois ticks no mesmo quadro chegariam juntos de qualquer jeito. */
  private publish(): void {
    const every = this.seats.size - 1 > FEW_GUESTS ? 2 : 1;
    if (this.tickCount - this.sentAt < every) return;
    this.sentAt = this.tickCount;
    if (this.frame.shots.length + this.frame.hits.length > 0) this.recent.push({ ...this.frame, tick: this.tickCount });
    this.recent = this.recent.filter(({ tick }) => this.tickCount - tick < REPEAT_TICKS);
    this.frame = { tick: 0, shots: [], hits: [] };
    this.output.onSnapshot((id) => this.snapshotFor(id));
  }

  /** Na eliminação, quem cai do mapa morre até o próximo round. */
  private fellOrReturned(seat: Seat, returned: boolean): void {
    if (!returned && seat.combat.health > 0 && this.rounds && !this.rounds.respawns) {
      seat.combat.health = 0;
      seat.member.deaths++;
      seat.respawnAt = Infinity;
      if (seat.state) this.casual?.killed(null, 0, this.trooperOf(seat, seat.state), this.tickCount);
    }
    if (returned || !this.rounds || this.rounds.respawns) this.spawn(seat, true);
  }

  private handlers(): Handler[] {
    return [...this.seats.values()].flatMap(({ state, member, combat, using }): Handler[] =>
      state ? [{ id: member.id, team: member.team, alive: combat.health > 0, using, pliers: this.casual?.hasPliers(member.id), body: state }] : [],
    );
  }

  /** Peixe estourado não conta ponto, só faz splash. */
  private fry(spots: readonly Point[]): void {
    for (const at of spots) this.arena.announce(at, FISH_WEAPON, this.tickCount);
  }

  private startRace(): void {
    this.racing = new Race(this.map, this.world.track!, this.rules!.rounds, this.tickCount);
    this.world.held = true;
    this.racing.onBoom = (at) => this.arena.announce(at, KART_BOOM, this.tickCount);
    this.racing.onHit = (attacker, victim) => {
      const [from, to] = [this.seats.get(attacker), this.seats.get(victim)];
      if (from) from.member.kills++;
      if (to) to.member.deaths++;
    };
  }

  private stepRace(race: Race): void {
    if ([...this.seats.values()].some(({ state }) => !state)) race.wait(this.tickCount);
    race.step(this.tickCount, [...this.seats.values()].flatMap(({ state, member, firing, backing }) => (state ? [{ id: member.id, body: state, fire: firing, backward: backing }] : [])));
    this.world.held = race.isHeld(this.tickCount);
    if (!race.isDone(this.tickCount)) return;
    if (this.rules!.changeMap && this.output.onMatchOver) this.output.onMatchOver();
    this.startRace();
    for (const seat of this.seats.values()) {
      Object.assign(seat.member, { kills: 0, deaths: 0 });
      if (seat.state) this.spawn(seat);
    }
  }

  private stepMatch(): void {
    if (!this.rounds) return;
    const players = this.handlers();
    if (this.rounds.thaw(this.tickCount)) {
      this.world.held = false;
      this.roundStart = this.tickCount;
    }
    const { planter, defuser } = this.objective!.hands;
    const blown = this.rounds.playing || this.rounds.frozen ? this.objective!.step(this.tickCount, players, this.rounds) : null;
    if (this.casual) this.stepCasual(this.casual, planter, defuser);
    if (blown) this.blowBomb(blown);
    const going = this.rounds.result === null;
    const event = this.rounds.step(this.tickCount, players, this.objective!.call(players));
    const { result, attackers } = this.rounds;
    if (going && result) this.casual?.finish({ ...result, attackers, planted: this.objective!.hands.planter >= 0 }, this.handlers());
    if (!event) return;
    if (event === 'finish') {
      if (this.rules!.changeMap && this.output.onMatchOver) {
        this.output.onMatchOver();
      }
      this.rounds = new Match(this.rules!, this.tickCount);
      for (const { member } of this.seats.values()) Object.assign(member, { kills: 0, deaths: 0 });
    }
    this.roundStart = this.tickCount;
    this.objective!.restart(this.rounds.attackers);
    this.garage.reset();
    const fromZero = event === 'finish' || this.rounds.swapped;
    this.casual?.open(this.rounds.attackers, this.tickCount, fromZero);
    this.world.held = this.rounds.frozen;
    for (const seat of this.seats.values()) if (seat.state) this.spawn(seat, false, fromZero || seat.combat.health <= 0 ? null : seat.combat);
  }

  private stepCasual(casual: Casual, planter: number, defuser: number): void {
    const now = this.objective!.hands;
    if (now.planter !== planter && now.planter >= 0) casual.planted(now.planter);
    if (now.defuser !== defuser && now.defuser >= 0) casual.defused(now.defuser);
    casual.step(this.tickCount, [...this.seats.values()].flatMap((seat) => (seat.state ? [this.trooperOf(seat, seat.state)] : [])));
  }

  /** Ninguém leva a culpa: pra contagem, cada um morre sozinho. */
  private blowBomb(at: Point): void {
    this.arena.announce(at, BOMB_WEAPON, this.tickCount);
    const outcome: Pick<Verdict, 'hits' | 'kills'> = { hits: [], kills: [] };
    for (const fighter of this.fighters()) {
      const { x, y, z } = fighter.body!;
      const damage = bombDamage(Math.hypot(x - at.x, y - at.y, z - at.z));
      if (damage >= 1) this.referee.hurt(outcome, fighter.id, fighter, damage, BOMB_WEAPON, false, this.tickCount);
    }
    this.settle(outcome);
  }

  private stepLocal(seat: Seat, state: PlayerState): void {
    const { input, pitch } = this.local.read();
    seat.yaw = input.yaw;
    seat.pitch = pitch;
    seat.seen = this.tickCount - HOST_DELAY * TICK_RATE;
    this.before = { ...state };
    const shot = stepSoldier(state, seat.combat, input, pitch, this.world);
    seat.using = input.use && state.sitting < 0 && !isRiding(state);
    this.noteKeys(seat, input);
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
      seat.using = command.input.use && state.sitting < 0 && !isRiding(state);
      this.noteKeys(seat, command.input);
      if (shot) this.resolve(seat, shot);
    }
  }

  private noteKeys(seat: Seat, { fire, forward }: PlayerInput): void {
    seat.firing = fire;
    seat.backing = forward < 0;
  }

  private fighterOf({ member, combat, history, shieldUntil, state }: Seat): Fighter {
    return { id: member.id, team: member.team, combat, history, shieldUntil, body: state ?? undefined, armor: this.casual?.armorOf(member.id) };
  }

  private fighters(): Fighter[] {
    return [...this.seats.values()].filter((seat) => seat.state).map((seat) => this.fighterOf(seat));
  }

  private resolve(shooter: Seat, shot: Shot): void {
    shooter.shieldUntil = 0;
    const self = this.fighterOf(shooter);
    if (this.map.haunted) this.wrath.provoke(self.id, shot.weapon, shot.rays, this.tickCount);
    if (WEAPONS[shot.weapon].projectile) {
      this.arena.launch(self, shot, this.tickCount);
      this.show({ shooter: self.id, weapon: shot.weapon, ends: [] });
      return;
    }
    const verdict = this.garage.rewound(shooter.seen, this.tickCount, () => this.referee.judge(self, shot, shooter.seen, this.tickCount, this.fighters()));
    this.garage.strike(self, shot, verdict.shot.ends, shooter.seen, this.tickCount);
    const { range, slot } = WEAPONS[shot.weapon];
    shot.rays.forEach((ray, i) => {
      const { x, y, z, surface } = verdict.shot.ends[i];
      const limit = surface === 'air' ? range : Math.hypot(x - ray.x, y - ray.y, z - ray.z);
      this.fry(this.fish.shoot(ray, limit, this.tickCount));
      const damage = damageOf(shot, 'chest', 0);
      const vanished = this.roamers.shoot(ray, limit, damage, self.id, this.tickCount) ?? (shooter.brain || !this.map.haunted ? null : this.hunter.shoot(ray, limit, damage, self.id, this.tickCount));
      if (vanished) this.arena.announce(vanished, SHREDS, this.tickCount);
    });
    if (slot !== MELEE) this.fish.scare(shooter.state!, this.tickCount);
    this.arena.strike(self.id, shot, verdict.shot.ends, this.tickCount);
    this.show(verdict.shot);
    this.settle(verdict);
  }

  private show(shot: ShotEvent): void {
    this.frame.shots.push(shot);
    this.hooks.onShot(shot);
  }

  /** Avisa quem bateu e quem apanhou, e conta as mortes. */
  private settle({ hits, kills }: Pick<Verdict, 'hits' | 'kills'>): void {
    this.frame.hits.push(...hits);
    for (const hit of hits) {
      if (hit.attacker === this.selfId && hit.victim !== this.selfId) this.hooks.onHit(hit);
      if (hit.victim === this.selfId) this.hooks.onHurt(hit);
    }
    for (const kill of kills) {
      const victim = this.seats.get(kill.victim)!;
      const killer = this.seats.get(kill.killer);
      if (killer && killer !== victim) {
        killer.member.kills++;
        if (this.rounds && this.objective!.killed(killer.member, kill.weapon, this.rounds)) this.rearm(killer);
      }
      if (victim.state) this.casual?.killed(killer && killer !== victim && killer.member.team !== victim.member.team ? killer.member.id : null, kill.weapon, this.trooperOf(victim, victim.state), this.tickCount);
      victim.member.deaths++;
      victim.respawnAt = this.rounds && !this.rounds.respawns ? Infinity : this.tickCount + COMBAT.respawnTime * TICK_RATE;
      this.hooks.onKill(kill);
      this.output.onKill(kill);
    }
  }

  /** Subiu de degrau: troca a arma na hora, sem perder a vida que tinha. */
  private rearm(seat: Seat): void {
    const loadout = this.objective!.loadoutOf(seat.member.id);
    if (!loadout || seat.combat.health <= 0) return;
    const { health, shots } = seat.combat;
    seat.combat = { ...createCombat(loadout), health, shots };
  }

  private packOthers(except: number): Snapshot['others'] {
    const round = (n: number) => Math.round(n * 1e3) / 1e3;
    return [...this.seats.values()].flatMap(({ member, state, combat, yaw, pitch }): Snapshot['others'] =>
      state && member.id !== except
        ? [[member.id, round(state.x), round(state.y), round(state.z), round(yaw), round(pitch), packFlags(state, combat.health <= 0), combat.loadout[combat.slot], round(state.heading), packGear(state, combat.reload > 0), round(leanOf(state.out))]]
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
      ...this.arena.pack(),
      wrath: this.wrath.view,
      match: this.match,
      flags: this.flags,
      pets: this.pets,
      cars: this.garage.pack(),
      race: this.race,
      nextbot: this.nextbot,
      strollers: this.strollers,
      shop: this.shopFor(seat),
      guns: this.guns,
      bomb: this.objective?.viewFor(seat.member.team, this.tickCount) ?? null,
      others: this.packOthers(id),
      news: this.recent.map(({ tick, shots, hits }) => [
        tick,
        shots.filter((shot) => shot.shooter !== id).map(packShot),
        hits.filter((hit) => hit.attacker === id && hit.victim !== id).map(packHit),
        hits.filter((hit) => hit.victim === id).map(packHurt),
      ]),
    };
  }

  others(): RemoteView[] {
    return this.interpolation.views((this.tickCount + this.alpha) * TICK);
  }
}
