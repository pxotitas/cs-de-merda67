import type { Team } from '../map/types';
import type { PlayerInput, PlayerState } from '../sim/types';

/** Aumente quando mudar mensagem, mapa ou física: versões diferentes não jogam juntas. */
export const PROTOCOL_VERSION = 2;
export const MAX_PLAYERS = 10;
export const NAME_LENGTH = 16;
export const SNAPSHOT_TICKS = 2;

export interface Member {
  id: number;
  name: string;
  team: Team;
  /** Já entrou no mapa, ou ainda está no menu. */
  playing: boolean;
  ping: number;
}

/** Teclas e mira de um tick. */
export interface Command {
  seq: number;
  input: PlayerInput;
  pitch: number;
}

export type Hello = { type: 'hello'; version: number; name: string };
export type HostEvent =
  | { type: 'welcome'; id: number; epoch: number; map: string; seed: number; members: Member[] }
  | { type: 'reject'; reason: 'version' | 'full' }
  | { type: 'members'; members: Member[] }
  | { type: 'map'; epoch: number; map: string; seed: number };

/** seq, teclas, yaw, pitch */
type PackedCommand = [number, number, number, number];
/** x, y, z, vx, vy, vz, flags, ticks no chão, fôlego */
type PackedState = [number, number, number, number, number, number, number, number, number];
/** id, x, y, z, yaw, pitch, flags */
type PackedOther = [number, number, number, number, number, number, number];

export interface CommandMessage {
  epoch: number;
  ping: number;
  commands: PackedCommand[];
}

export interface Snapshot {
  epoch: number;
  tick: number;
  /** Última entrada deste cliente que o host já processou. */
  ack: number;
  /** Sobe a cada respawn, com a mira inicial. */
  respawn: [count: number, yaw: number];
  self: PackedState | null;
  others: PackedOther[];
}

const KEYS = { forward: 1, back: 2, left: 4, right: 8, jump: 16, crouch: 32, walk: 64, sprint: 128 };
const FULL_TURN = Math.PI * 2;

/** Arredonda a mira igual nos dois lados, pra previsão e host usarem o mesmo número. */
export function quantizeYaw(yaw: number): number {
  const wrapped = yaw - FULL_TURN * Math.floor((yaw + Math.PI) / FULL_TURN);
  return Math.round(wrapped * 1e4) / 1e4;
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
    (input.sprint ? KEYS.sprint : 0);
  return [seq, keys, input.yaw, Math.round(pitch * 1e3) / 1e3];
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
    },
  };
}

const GROUNDED = 1;
const CROUCHED = 2;
const WINDED = 4;

export function packFlags(p: PlayerState): number {
  return (p.grounded ? GROUNDED : 0) | (p.crouched ? CROUCHED : 0);
}

export function unpackFlags(flags: number): { grounded: boolean; crouched: boolean } {
  return { grounded: (flags & GROUNDED) > 0, crouched: (flags & CROUCHED) > 0 };
}

export function packState(p: PlayerState): PackedState {
  return [p.x, p.y, p.z, p.vx, p.vy, p.vz, packFlags(p) | (p.winded ? WINDED : 0), p.groundTicks, p.stamina];
}

export function unpackState([x, y, z, vx, vy, vz, flags, groundTicks, stamina]: PackedState): PlayerState {
  return { x, y, z, vx, vy, vz, ...unpackFlags(flags), winded: (flags & WINDED) > 0, groundTicks, stamina };
}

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
export function readCommands(data: unknown): { epoch: number; ping: number; commands: Command[] } | null {
  if (!isRecord(data) || !Array.isArray(data.commands) || data.commands.length > MAX_COMMANDS) return null;
  if (!Number.isFinite(data.epoch) || !data.commands.every((c) => isNumbers(c, 4) && Number.isInteger(c[0]))) return null;
  const ping = Number.isFinite(data.ping) ? Math.max(0, Math.min(999, Math.round(data.ping as number))) : 0;
  return { epoch: data.epoch as number, ping, commands: (data.commands as PackedCommand[]).map(unpackCommand) };
}

export function readHello(data: unknown): Hello | null {
  if (!isRecord(data) || data.type !== 'hello' || typeof data.version !== 'number') return null;
  return { type: 'hello', version: data.version, name: cleanName(data.name) };
}

export function readSnapshot(data: unknown): Snapshot | null {
  if (!isRecord(data) || !Number.isFinite(data.tick) || !Number.isFinite(data.epoch) || !Number.isFinite(data.ack)) return null;
  if (!isNumbers(data.respawn, 2) || !(data.self === null || isNumbers(data.self, 9))) return null;
  if (!Array.isArray(data.others) || !data.others.every((o) => isNumbers(o, 7))) return null;
  return data as unknown as Snapshot;
}
