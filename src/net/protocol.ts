import type { Team } from '../map/types';
import type { HitEvent, HurtEvent, KillEvent, ShotEvent, Surface } from '../combat/events';
import type { CombatState } from '../sim/combat';
import type { PlayerInput, PlayerState } from '../sim/types';
import { cleanCharacter } from '../sim/characters';
import type { Loadout, Slot } from '../sim/weapons';

/** Aumente quando mudar mensagem, mapa ou física: versões diferentes não jogam juntas. */
export const PROTOCOL_VERSION = 4;
export const MAX_PLAYERS = 10;
export const NAME_LENGTH = 16;
export const SNAPSHOT_TICKS = 2;

export interface Member {
  id: number;
  name: string;
  team: Team;
  character: number;
  /** Já entrou no mapa, ou ainda está no menu. */
  playing: boolean;
  ping: number;
  kills: number;
  deaths: number;
}

/** Teclas e mira de um tick. */
export interface Command {
  seq: number;
  input: PlayerInput;
  pitch: number;
}

export type Hello = { type: 'hello'; version: number; name: string; character: number };
export type ClientEvent = Hello | { type: 'team' } | { type: 'loadout'; loadout: Loadout } | { type: 'character'; character: number };
export type HostEvent =
  | ({ type: 'kill' } & KillEvent)
  | { type: 'welcome'; id: number; epoch: number; map: string; seed: number; members: Member[] }
  | { type: 'reject'; reason: 'version' | 'full' | 'kicked' }
  | { type: 'members'; members: Member[] }
  | { type: 'map'; epoch: number; map: string; seed: number };

/** seq, teclas, yaw, pitch */
type PackedCommand = [number, number, number, number];
/** x, y, z, vx, vy, vz, flags, ticks no chão, fôlego */
type PackedState = [number, number, number, number, number, number, number, number, number];
/** id, x, y, z, yaw, pitch, flags, arma na mão */
type PackedOther = [number, number, number, number, number, number, number, number];
/** atirador, arma e depois x, y, z, superfície de cada projétil */
type PackedShot = number[];

export interface CommandMessage {
  epoch: number;
  ping: number;
  /** Tick do host que este cliente está vendo os outros. */
  seen: number;
  commands: PackedCommand[];
}

export interface Snapshot {
  epoch: number;
  tick: number;
  /** Última entrada deste cliente que o host já processou. */
  ack: number;
  /** Sobe a cada respawn, com a mira inicial. */
  respawn: [count: number, yaw: number];
  self: number[] | null;
  others: PackedOther[];
  shots: PackedShot[];
  hits: [victim: number, damage: number, head: number][];
  hurts: [attacker: number, damage: number][];
}

const KEYS = { forward: 1, back: 2, left: 4, right: 8, jump: 16, crouch: 32, walk: 64, sprint: 128, fire: 256, alt: 512, reload: 1024 };
/** A arma pedida ocupa os dois bits depois das teclas. */
const SLOT_SHIFT = 11;
const FULL_TURN = Math.PI * 2;

/** Arredonda a mira igual nos dois lados, pra previsão e host usarem o mesmo número. */
export function quantizeYaw(yaw: number): number {
  return quantizeAngle(yaw - FULL_TURN * Math.floor((yaw + Math.PI) / FULL_TURN));
}

export function quantizeAngle(angle: number): number {
  return Math.round(angle * 1e4) / 1e4;
}

export function packCommand({ seq, input, pitch }: Command): PackedCommand {
  const keys =
    (input.forward > 0 ? KEYS.forward : 0) |
    (input.forward < 0 ? KEYS.back : 0) |
    (input.right < 0 ? KEYS.left : 0) |
    (input.right > 0 ? KEYS.right : 0) |
    (input.jump ? KEYS.jump : 0) |
    (input.crouch ? KEYS.crouch : 0) |
    (input.walk ? KEYS.walk : 0) |
    (input.sprint ? KEYS.sprint : 0) |
    (input.fire ? KEYS.fire : 0) |
    (input.alt ? KEYS.alt : 0) |
    (input.reload ? KEYS.reload : 0) |
    (input.slot << SLOT_SHIFT);
  return [seq, keys, input.yaw, pitch];
}

function unpackCommand([seq, keys, yaw, pitch]: PackedCommand): Command {
  const axis = (plus: number, minus: number) => Number((keys & plus) > 0) - Number((keys & minus) > 0);
  return {
    seq,
    pitch: Math.max(-1.6, Math.min(1.6, pitch)),
    input: {
      forward: axis(KEYS.forward, KEYS.back),
      right: axis(KEYS.right, KEYS.left),
      yaw: quantizeYaw(yaw),
      jump: (keys & KEYS.jump) > 0,
      crouch: (keys & KEYS.crouch) > 0,
      walk: (keys & KEYS.walk) > 0,
      sprint: (keys & KEYS.sprint) > 0,
      fire: (keys & KEYS.fire) > 0,
      alt: (keys & KEYS.alt) > 0,
      reload: (keys & KEYS.reload) > 0,
      slot: (keys >> SLOT_SHIFT) & 3,
    },
  };
}

const GROUNDED = 1;
const CROUCHED = 2;
const WINDED = 4;
const DEAD = 8;

export function packFlags(p: PlayerState, dead = false): number {
  return (p.grounded ? GROUNDED : 0) | (p.crouched ? CROUCHED : 0) | (dead ? DEAD : 0);
}

export function unpackFlags(flags: number): { grounded: boolean; crouched: boolean; dead: boolean } {
  return { grounded: (flags & GROUNDED) > 0, crouched: (flags & CROUCHED) > 0, dead: (flags & DEAD) > 0 };
}

function packState(p: PlayerState): PackedState {
  return [p.x, p.y, p.z, p.vx, p.vy, p.vz, packFlags(p) | (p.winded ? WINDED : 0), p.groundTicks, p.stamina];
}

function unpackState([x, y, z, vx, vy, vz, flags, groundTicks, stamina]: PackedState): PlayerState {
  const { grounded, crouched } = unpackFlags(flags);
  return { x, y, z, vx, vy, vz, grounded, crouched, winded: (flags & WINDED) > 0, groundTicks, stamina };
}

const STATE_LENGTH = 9;
const SELF_LENGTH = 26;

/** Tudo que o próprio jogador precisa pra refazer a previsão: corpo e arma. */
export function packSelf(p: PlayerState, c: CombatState): number[] {
  return [
    ...packState(p),
    c.health,
    ...c.loadout,
    c.slot,
    ...c.ammo.slice(0, 2),
    ...c.reserve.slice(0, 2),
    c.wait,
    c.reload,
    c.zoom,
    Number(c.fireHeld) + Number(c.altHeld) * 2,
    c.shots,
    c.spray,
    c.kickPitch,
    c.kickYaw,
  ];
}

export function unpackSelf(data: readonly number[]): { player: PlayerState; combat: CombatState } {
  const [health, primary, secondary, knife, slot, ammo0, ammo1, reserve0, reserve1, wait, reload, zoom, held, shots, spray, kickPitch, kickYaw] =
    data.slice(STATE_LENGTH);
  return {
    player: unpackState(data.slice(0, STATE_LENGTH) as PackedState),
    combat: {
      health,
      loadout: [primary, secondary, knife],
      slot: slot as Slot,
      ammo: [ammo0, ammo1, 0],
      reserve: [reserve0, reserve1, 0],
      wait,
      reload,
      zoom,
      fireHeld: (held & 1) > 0,
      altHeld: (held & 2) > 0,
      shots,
      spray,
      kickPitch,
      kickYaw,
    },
  };
}

const SURFACES: readonly Surface[] = ['air', 'wall', 'body'];
const centimeters = (n: number) => Math.round(n * 100) / 100;

export function packShot({ shooter, weapon, ends }: ShotEvent): PackedShot {
  return [shooter, weapon, ...ends.flatMap((e) => [centimeters(e.x), centimeters(e.y), centimeters(e.z), SURFACES.indexOf(e.surface)])];
}

export function unpackShot([shooter, weapon, ...rest]: PackedShot): ShotEvent {
  const ends = Array.from({ length: Math.floor(rest.length / 4) }, (_, i) => {
    const [x, y, z, surface] = rest.slice(i * 4, i * 4 + 4);
    return { x, y, z, surface: SURFACES[surface] ?? 'air' };
  });
  return { shooter, weapon, ends };
}

export const packHit = ({ victim, damage, head }: HitEvent): Snapshot['hits'][number] => [victim, damage, Number(head)];
export const packHurt = ({ attacker, damage }: HurtEvent): Snapshot['hurts'][number] => [attacker, damage];

export function cleanName(name: unknown): string {
  const text = typeof name === 'string' ? name : '';
  // Tira caracteres de controle e de direção, que bagunçam a lista.
  return text.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').trim().slice(0, NAME_LENGTH) || 'sem nome';
}

const MAX_COMMANDS = 24;

function isRecord(data: unknown): data is Record<string, unknown> {
  return typeof data === 'object' && data !== null;
}

function isNumbers(data: unknown, length: number): data is number[] {
  return Array.isArray(data) && data.length === length && data.every((n) => Number.isFinite(n));
}

/** O que chega de um cliente nunca é confiável: formato errado vira null. */
export function readCommands(data: unknown): { epoch: number; ping: number; seen: number; commands: Command[] } | null {
  if (!isRecord(data) || !Array.isArray(data.commands) || data.commands.length > MAX_COMMANDS) return null;
  if (!Number.isFinite(data.epoch) || !data.commands.every((c) => isNumbers(c, 4) && Number.isInteger(c[0]))) return null;
  const ping = Number.isFinite(data.ping) ? Math.max(0, Math.min(999, Math.round(data.ping as number))) : 0;
  const seen = Number.isFinite(data.seen) ? (data.seen as number) : 0;
  return { epoch: data.epoch as number, ping, seen, commands: (data.commands as PackedCommand[]).map(unpackCommand) };
}

export function readHello(data: unknown): Hello | null {
  if (!isRecord(data) || data.type !== 'hello' || typeof data.version !== 'number') return null;
  return { type: 'hello', version: data.version, name: cleanName(data.name), character: cleanCharacter(data.character) };
}

export function readSnapshot(data: unknown): Snapshot | null {
  if (!isRecord(data) || !Number.isFinite(data.tick) || !Number.isFinite(data.epoch) || !Number.isFinite(data.ack)) return null;
  if (!isNumbers(data.respawn, 2) || !(data.self === null || isNumbers(data.self, SELF_LENGTH))) return null;
  if (!Array.isArray(data.others) || !data.others.every((o) => isNumbers(o, 8))) return null;
  for (const list of [data.shots, data.hits, data.hurts]) {
    if (!Array.isArray(list) || !list.every((entry: unknown) => Array.isArray(entry) && entry.every(Number.isFinite))) return null;
  }
  return data as unknown as Snapshot;
}
