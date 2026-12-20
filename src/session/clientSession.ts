import { traceShot, type Target } from '../combat/trace';
import { unpackCars } from '../combat/garage';
import { RACE_PHASE } from '../kart/raceView';
import { BreakableField } from '../map/breakableField';
import type { GameMap } from '../map/types';
import { carsOf } from '../map/parking';
import { createWorld } from '../map/world';
import { Interpolation, type RemoteView } from '../net/interpolation';
import { packCommand, unpackSelf, unpackShot, type ClientEvent, type Command, type CommandMessage, type Member, type Snapshot } from '../net/protocol';
import { createCombat, type CombatState, type Shot } from '../sim/combat';
import { PLAYER, TICK } from '../sim/config';
import { setCars } from '../sim/cars';
import { createPlayer } from '../sim/player';
import { stepSoldier } from '../sim/soldier';
import type { PlayerState, World } from '../sim/types';
import { DEFAULT_LOADOUT, WEAPONS, type Loadout } from '../sim/weapons';
import { TickClock } from './clock';
import type { Deal } from './casual';
import { PHASE } from './match';
import type { LocalInput, LooseThings, Session, SessionHooks } from './session';
import { OwnBlasts } from './ownBlasts';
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
  combat: CombatState = createCombat(DEFAULT_LOADOUT);
  /** Ida e volta na rede. Quem mede é a sala. */
  ping = 0;
  /** Do aperto da tecla até a resposta do host, contando os quadros dos dois lados. */
  response = 0;
  snacksTaken = 0;
  loose: LooseThings = { flying: [], broken: [], knocks: [], drops: [], wrath: null };
  match: Snapshot['match'] = null;
  bomb: Snapshot['bomb'] = null;
  shop: Snapshot['shop'] = null;
  guns: Snapshot['guns'] = [];
  flags: Snapshot['flags'] = null;
  pets: Snapshot['pets'] = [];
  race: Snapshot['race'] = null;
  nextbot: Snapshot['nextbot'] = null;
  strollers: Snapshot['strollers'] = [];
  private readonly field: BreakableField;
  private readonly homes: ReturnType<typeof carsOf>;
  private readonly blasts: OwnBlasts;
  private newestBlast = 0;
  private newestNews = -1;
  private readonly clock = new TickClock();
  private readonly interpolation = new Interpolation(DELAY, true);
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
    private readonly tell: (event: ClientEvent) => void = () => {},
    private readonly now: () => number = () => performance.now() / 1000,
  ) {
    this.members = members;
    this.world = createWorld(map);
    this.field = new BreakableField(map, this.world);
    this.homes = carsOf(map);
    this.blasts = new OwnBlasts(this.world);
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

  arm(loadout: Loadout): void {
    this.tell({ type: 'loadout', loadout });
  }

  trade(deal: Deal, item: number): void {
    this.tell({ type: 'trade', deal, item });
  }

  dress(character: number): void {
    this.tell({ type: 'character', character });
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
      const shot = stepSoldier(this.player, this.combat, command.input, command.pitch, this.world);
      this.hooks.onStep(this.before, this.player);
      if (shot) this.preview(shot, command.seq);
      this.blasts.push(command.seq, this.player);
    }
    this.send({ epoch: this.epoch, ping: Math.round(this.ping), seen: Math.round((this.interpolation.shownAt(this.now()) / TICK) * 1e3) / 1e3, commands: this.pending.slice(-RESEND).map(packCommand) });
  }

  /** Mostra o próprio tiro na hora. O dano só vem quando o host confirma. */
  private preview(shot: Shot, seq: number): void {
    if (WEAPONS[shot.weapon].projectile) {
      this.blasts.launch(shot, seq, this.player);
      this.hooks.onShot({ shooter: this.selfId, weapon: shot.weapon, ends: [] });
      return;
    }
    const own = this.members.find((m) => m.id === this.selfId)?.team;
    const targets = this.others().flatMap((view): Target[] => {
      const enemy = this.members.find((m) => m.id === view.id)?.team !== own;
      return enemy && !view.dead ? [{ ...view, height: view.crouched ? PLAYER.crouchHeight : PLAYER.height }] : [];
    });
    const { range } = WEAPONS[shot.weapon];
    const ends = shot.rays.map((ray) => traceShot(this.world, ray, range, targets, { car: this.player.ride }).end);
    this.hooks.onShot({ shooter: this.selfId, weapon: shot.weapon, ends });
  }

  receive(snapshot: Snapshot): void {
    if (snapshot.epoch !== this.epoch || snapshot.tick <= this.newestTick) return;
    this.newestTick = snapshot.tick;
    this.snacksTaken = snapshot.snacks;
    this.loose = snapshot;
    this.match = snapshot.match;
    this.bomb = snapshot.bomb;
    this.shop = snapshot.shop;
    this.guns = snapshot.guns;
    this.flags = snapshot.flags;
    this.pets = snapshot.pets;
    this.race = snapshot.race;
    this.nextbot = snapshot.nextbot;
    this.strollers = snapshot.strollers;
    this.world.held = snapshot.race?.[0] === RACE_PHASE.grid || snapshot.match?.[0] === PHASE.freeze;
    this.field.setBroken(snapshot.broken);
    setCars(this.world, unpackCars(this.homes, snapshot.cars));
    for (const [id, weapon, x, y, z] of snapshot.blasts) {
      if (id <= this.newestBlast) continue;
      this.newestBlast = id;
      this.hooks.onBlast({ weapon, x, y, z });
    }
    const now = this.now();
    this.interpolation.push(snapshot.tick * TICK, now, snapshot.others);
    for (const [tick, shots, hits, hurts] of snapshot.news) {
      if (tick <= this.newestNews) continue;
      this.newestNews = tick;
      for (const shot of shots) this.hooks.onShot(unpackShot(shot));
      for (const [victim, damage, head] of hits) this.hooks.onHit({ victim, damage, head: head > 0 });
      for (const [attacker, damage] of hurts) this.hooks.onHurt({ attacker, damage });
    }
    if (!snapshot.self) return;

    const acked = this.pending.find((command) => command.seq === snapshot.ack);
    if (acked) this.response += ((now - acked.sentAt) * 1000 - this.response) * 0.1;
    this.pending = this.pending.filter((command) => command.seq > snapshot.ack);
    this.blasts.forget(snapshot.ack);

    const predicted = this.player;
    const self = unpackSelf(snapshot.self);
    this.player = self.player;
    this.combat = self.combat;
    this.before = { ...this.player };
    for (const command of this.pending) {
      this.before = { ...this.player };
      stepSoldier(this.player, this.combat, command.input, command.pitch, this.world);
      this.blasts.push(command.seq, this.player);
    }
    const [respawns, yaw] = snapshot.respawn;
    if (respawns !== this.respawns) {
      this.respawns = respawns;
      this.blasts.clear();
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
