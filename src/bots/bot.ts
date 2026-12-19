import type { Point } from '../combat/blast';
import type { Command } from '../net/protocol';
import type { Surroundings } from '../session/hostSession';
import { COMBAT, TICK_RATE } from '../sim/config';
import { currentWeapon } from '../sim/combat';
import { IDLE_INPUT, type PlayerInput, type PlayerState } from '../sim/types';
import { Aim } from './aim';
import { bestSlot, GRENADE, grenadeOf, hasAmmo, keyFor, lobPitch, needsReload, rangeOf, SNACK_BOX } from './arms';
import { BOTS } from './config';
import { Memory } from './memory';
import type { Navigator } from './navigator';
import { Pilot, type Heading } from './pilot';
import { findBeat, findCover, findFlank, findSnack } from './places';
import { chestOf, eyesOf, flatGap, headOf, pitchTo, yawTo } from './senses';
import { SKILLS, type Skill } from './skills';
import type { Squad } from './squad';

type Mood = 'ronda' | 'briga' | 'caça' | 'cerco' | 'esconde' | 'come';

const seconds = (value: number) => Math.round(value * TICK_RATE);
const LOOK = seconds(BOTS.lookEvery);
const THINK = seconds(BOTS.thinkEvery);
/** Descanso entre uma fuga e outra, senão ele só foge. */
const BRAVE = seconds(6);
/** A partir daqui ele atira em rajada. */
const BURST_FROM = 12;
const PEEK = 0.9;
const HURT = 70;

/** Um bot: olha, decide o que fazer e aperta as mesmas teclas que uma pessoa apertaria. */
export class Bot {
  private readonly aim = new Aim();
  private readonly pilot = new Pilot();
  private readonly memory: Memory;
  private body: PlayerState | null = null;
  private mood: Mood = 'ronda';
  private goal: Point | null = null;
  private moodUntil = 0;
  private hideAgainAt = 0;
  private strafe = 1;
  private strafeUntil = 0;
  private burstLeft = 0;
  private pauseUntil = 0;
  private lob: { at: Point; until: number } | null = null;
  private lobAgainAt = 0;
  private aimHigh = false;

  constructor(private readonly squad: Squad, private readonly index: number) {
    this.memory = new Memory(squad);
  }

  think(tick: number, around: Surroundings): Omit<Command, 'seq'> {
    const level = this.squad.level();
    if (level === 'parado') return this.pose(tick, around);
    const { body, combat } = around;
    if (body !== this.body) this.wakeUp(tick, around);
    const { navigator } = this.squad;
    if (combat.health <= 0 || !navigator) {
      this.squad.stepBack(around.id);
      return { pitch: this.aim.pitch, input: { ...IDLE_INPUT, yaw: this.aim.yaw } };
    }
    const skill = SKILLS[level];
    if ((tick + this.index * 2) % LOOK === 0) this.memory.look(tick, around, this.aim.yaw, skill);
    if ((tick + this.index * 4) % THINK === 0) this.decide(tick, around, navigator, skill);
    return this.act(tick, around, navigator, skill);
  }

  /** Boneco de treino: para, anda de lado e agacha. Nunca atira. */
  private pose(tick: number, { yaw }: Surroundings): Omit<Command, 'seq'> {
    const phase = Math.floor(tick / 45 + this.index * 1.7) % 6;
    this.aim.face(yaw);
    return { pitch: 0, input: { ...IDLE_INPUT, yaw, right: [1, -1, 0, -1, 1, 0][phase], crouch: phase === 5 && this.index % 2 === 0 } };
  }

  private wakeUp(tick: number, { body, yaw }: Surroundings): void {
    this.body = body;
    this.aim.face(yaw);
    this.memory.reset(tick);
    this.pilot.stop();
    this.lob = null;
    this.burstLeft = this.pauseUntil = this.hideAgainAt = 0;
    this.enter('ronda', null, tick, 0);
  }

  private enter(mood: Mood, goal: Point | null, tick: number, time: number): void {
    this.mood = mood;
    this.goal = goal;
    this.moodUntil = tick + seconds(time);
  }

  private decide(tick: number, around: Surroundings, navigator: Navigator, skill: Skill): void {
    const { body, combat, map, world, id } = around;
    const { prey } = this.memory;
    const seen = this.memory.sees(tick);
    if (this.mood !== 'caça' && this.mood !== 'briga') this.squad.stepBack(id);
    if (this.mood === 'esconde' && tick < this.moodUntil && !this.recovered(around)) return;

    const weak = combat.health <= skill.scared;
    const dry = needsReload(combat, 0) && !hasAmmo(combat, 1);
    if (prey && (weak || dry) && tick >= this.hideAgainAt) {
      const cover = findCover(navigator, world, body, prey.at);
      this.hideAgainAt = tick + BRAVE;
      if (cover) {
        this.enter('esconde', cover, tick, BOTS.hideTime);
        this.hideAgainAt = this.moodUntil + BRAVE;
        return;
      }
    }
    if (seen) {
      if (this.mood !== 'briga') this.aimHigh = Math.random() < skill.head;
      this.enter('briga', prey!.at, tick, 0);
      return;
    }
    if (prey) {
      this.considerGrenade(tick, around, skill);
      const pushes = this.squad.mayPush(id, skill.pushers);
      if (pushes) this.enter('caça', prey.at, tick, 0);
      else if (this.mood !== 'cerco' || tick >= this.moodUntil) this.enter('cerco', findFlank(navigator, body, prey.at), tick, 4);
      // Chegou e não tinha ninguém.
      if (pushes && flatGap(body, prey.at) < 1.5 && Math.abs(body.y - prey.at.y) < 2) this.memory.prey = null;
      return;
    }
    const snack = combat.health < HURT ? findSnack(map, body, around.snacksTaken) : null;
    if (snack) this.enter('come', snack, tick, 0);
    else if (this.mood !== 'ronda' || !this.goal || (!this.pilot.moving && tick >= this.moodUntil)) this.enter('ronda', findBeat(navigator, body, map), tick, 1 + Math.random() * 2);
  }

  /** Curou, recarregou e respirou: hora de voltar. */
  private recovered({ body, combat }: Surroundings): boolean {
    const there = this.goal !== null && flatGap(body, this.goal) < 1;
    const fed = combat.health > HURT || !hasAmmo(combat, SNACK_BOX);
    return there && fed && combat.reload === 0 && !needsReload(combat, 0.5);
  }

  private considerGrenade(tick: number, { body, combat }: Surroundings, skill: Skill): void {
    const { prey } = this.memory;
    const gap = flatGap(body, prey!.at);
    const [near, far] = BOTS.grenadeReach;
    if (this.lob || tick < this.lobAgainAt || !prey!.sure || gap < near || gap > far || !hasAmmo(combat, GRENADE)) return;
    this.lobAgainAt = tick + seconds(5);
    if (Math.random() < skill.grenade) this.lob = { at: { ...prey!.at }, until: tick + seconds(2.5) };
  }

  private act(tick: number, around: Surroundings, navigator: Navigator, skill: Skill): Omit<Command, 'seq'> {
    const { body, combat } = around;
    const input: PlayerInput = { ...IDLE_INPUT };
    const seen = this.memory.sees(tick);
    const heading = seen && this.mood === 'briga' ? this.dance(tick, around, navigator) : this.walk(tick, body, navigator);
    if (this.lob && !seen) this.throwAt(tick, around, input);
    else if (this.mood === 'esconde' && !seen) this.recover(tick, around, input);
    else this.wield(around, input, seen);

    if (seen) this.shoot(tick, around, input, skill);
    else if (!this.lob) this.watch(body, heading, skill);
    this.steer(input, body, heading, seen);
    input.yaw = this.aim.yaw;
    input.crouch ||= this.mood === 'esconde' && !heading && combat.reload > 0;
    return { pitch: Math.max(-1.5, Math.min(1.5, this.aim.pitch)), input };
  }

  private walk(tick: number, body: PlayerState, navigator: Navigator): Heading | null {
    if (!this.goal) return null;
    const arrived = flatGap(body, this.goal) < PEEK && Math.abs(body.y - this.goal.y) < 1.5;
    if (arrived) {
      this.pilot.stop();
      return null;
    }
    if (!this.pilot.go(this.goal, body, navigator, tick)) {
      this.goal = null;
      return null;
    }
    return this.pilot.step(body, tick);
  }

  /** Na briga: chega na distância boa da arma e fica indo de um lado pro outro. */
  private dance(tick: number, { body, combat }: Surroundings, navigator: Navigator): Heading | null {
    const { at } = this.memory.prey!;
    const gap = flatGap(body, at) || 1;
    const [near, far] = rangeOf(combat);
    if (gap > far) {
      this.pilot.go(at, body, navigator, tick);
      return this.pilot.step(body, tick);
    }
    this.pilot.stop();
    if (tick >= this.strafeUntil) {
      this.strafe = Math.random() < 0.2 ? 0 : this.strafe === 0 ? (Math.random() < 0.5 ? 1 : -1) : -this.strafe;
      this.strafeUntil = tick + seconds(0.35 + Math.random() * 0.7);
    }
    const to = { x: (at.x - body.x) / gap, z: (at.z - body.z) / gap };
    const back = gap < near ? -0.8 : 0;
    const x = to.z * this.strafe + to.x * back;
    const z = -to.x * this.strafe + to.z * back;
    if (x === 0 && z === 0) return null;
    const length = Math.hypot(x, z);
    const ahead = { x: body.x + (x / length) * PEEK + body.vx * 0.15, y: body.y, z: body.z + (z / length) * PEEK + body.vz * 0.15 };
    if (!navigator.stands(ahead)) {
      this.strafeUntil = 0;
      return null;
    }
    return { x, z, jump: false, slow: false };
  }

  private shoot(tick: number, { body, combat, fighters }: Surroundings, input: PlayerInput, skill: Skill): void {
    const prey = this.memory.prey!;
    if (tick - prey.since < seconds(skill.reaction)) return;
    const target = fighters.find(({ id }) => id === prey.id)!.body;
    const eyes = eyesOf(body);
    const spotAt = prey.part === 'head' || this.aimHigh ? headOf(target) : chestOf(target);
    const gap = flatGap(eyes, spotAt);
    const weapon = currentWeapon(combat);
    const left = this.aim.track(yawTo(eyes, spotAt) - combat.kickYaw * skill.control, pitchTo(eyes, spotAt) - combat.kickPitch * skill.control, skill, tick);
    if (weapon.slot >= GRENADE) return;
    if (weapon.slot === 2) {
      input.fire = gap < weapon.range;
      return;
    }
    if (weapon.kind === 'escopeta' && gap > 16) return;
    const wide = Math.max(0.05, 0.5 / Math.max(1, gap));
    if (left > wide || tick < this.pauseUntil) return;
    if (gap > BURST_FROM && weapon.auto) {
      if (this.burstLeft <= 0) this.burstLeft = skill.burst;
      if (combat.wait === 0 && --this.burstLeft === 0) this.pauseUntil = tick + seconds(skill.pause);
    }
    input.alt = gap > BURST_FROM && weapon.zoom.length === 1;
    input.fire = weapon.auto || !combat.fireHeld;
  }

  /** Sem ninguém à vista: olha pra onde anda, ou pra onde acha que a pessoa está. */
  private watch(body: PlayerState, heading: Heading | null, skill: Skill): void {
    const { prey } = this.memory;
    const eyes = eyesOf(body);
    if (prey && (!heading || flatGap(body, prey.at) < 9)) this.aim.turn(yawTo(eyes, prey.at), pitchTo(eyes, { ...prey.at, y: prey.at.y + 1.2 }), skill.turn);
    else if (heading) this.aim.turn(Math.atan2(-heading.x, -heading.z), 0, skill.turn * 0.7);
    else this.aim.turn(this.aim.yaw + 0.25, 0, 0.6);
  }

  private wield({ combat }: Surroundings, input: PlayerInput, seen: boolean): void {
    const slot = bestSlot(combat, seen);
    if (combat.slot !== slot) input.slot = keyFor(slot);
    else input.reload = !seen && needsReload(combat, 0.4);
  }

  /** Escondido: come a marmita, depois recarrega. */
  private recover(tick: number, around: Surroundings, input: PlayerInput): void {
    const { body, combat } = around;
    const hungry = combat.health <= COMBAT.health - 40 && hasAmmo(combat, SNACK_BOX);
    const safe = this.goal !== null && flatGap(body, this.goal) < 2.5;
    if (!hungry || !safe) {
      this.wield(around, input, false);
      return;
    }
    if (combat.slot !== SNACK_BOX) input.slot = keyFor(SNACK_BOX);
    else input.fire = combat.wait === 0 && tick % 2 === 0;
  }

  private throwAt(tick: number, around: Surroundings, input: PlayerInput): void {
    const { body, combat } = around;
    const spec = grenadeOf(combat);
    const eyes = eyesOf(body);
    const pitch = spec && lobPitch(spec, flatGap(eyes, this.lob!.at), this.lob!.at.y - eyes.y);
    if (tick >= this.lob!.until || pitch === null || !hasAmmo(combat, GRENADE)) {
      this.lob = null;
      return;
    }
    if (combat.slot !== GRENADE) {
      input.slot = keyFor(GRENADE);
      return;
    }
    const left = this.aim.turn(yawTo(eyes, this.lob!.at), pitch, 7);
    if (left > 0.05 || combat.wait > 0 || combat.reload > 0) return;
    input.fire = true;
    this.lob = null;
  }

  /** Transforma a direção no mapa em frente e lado, vistos de onde ele olha. */
  private steer(input: PlayerInput, body: PlayerState, heading: Heading | null, seen: boolean): void {
    if (!heading) return;
    const sin = Math.sin(this.aim.yaw);
    const cos = Math.cos(this.aim.yaw);
    input.forward = -(heading.x * sin + heading.z * cos);
    input.right = heading.x * cos - heading.z * sin;
    input.jump = heading.jump;
    input.walk = heading.slow;
    const hurry = this.mood === 'caça' || this.mood === 'esconde';
    input.sprint = hurry && !seen && !heading.slow && input.forward > Math.abs(input.right) && body.stamina > 0.25;
  }
}
