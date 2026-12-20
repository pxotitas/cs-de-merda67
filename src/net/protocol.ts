import type { Team } from '../map/types';
import type { HitEvent, HurtEvent, KillEvent, ShotEvent, Surface } from '../combat/events';
import type { CombatState } from '../sim/combat';
import type { PlayerInput, PlayerState } from '../sim/types';
import { BOMB_LENGTH, type BombView } from '../combat/bomb';
import { FLAGS_LENGTH, type FlagsView } from '../combat/flags';
import { NEXTBOT_LENGTH, type NextbotView } from '../combat/nextbot';
import { DROPS } from '../combat/drops';
import { FISH, PET_LENGTH, type PackedPet } from '../combat/pets';
import { DEALS, SHOP_SELF_LENGTH, type Deal, type ShopView } from '../session/casual';
import { MATCH_LENGTH, type MatchView } from '../session/match';
import { WRATH_LENGTH, type WrathView } from '../combat/wrath';
import { ROAMER_PICTURES } from '../render/materials';
import { PICTURES } from '../render/pictureNames';
import { isRaceView, type RaceView } from '../kart/raceView';
import { SKY_BODIES } from '../sim/daylight';
import { cleanCharacter } from '../sim/characters';
import { SLOTS, WEAPONS, type Loadout, type Slot } from '../sim/weapons';

/** Aumente quando mudar mensagem, mapa ou física: versões diferentes não jogam juntas. */
export const PROTOCOL_VERSION = 33;
export const MAX_PLAYERS = 10;
export const NAME_LENGTH = 16;
/** Até esta quantidade de convidados, o host manda o estado a cada tick. Com mais gente, a cada dois, pra não encher a internet dele. */
export const FEW_GUESTS = 4;
export const CHAT_LENGTH = 120;

export interface Member {
  id: number;
  name: string;
  team: Team;
  character: number;
  /** O host confirmou a conta desta pessoa. */
  verified: boolean;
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

export type Hello = { type: 'hello'; version: number; name: string; character: number; ticket: string | null };
export type ClientEvent = Hello | { type: 'team' } | { type: 'loadout'; loadout: Loadout } | { type: 'character'; character: number } | { type: 'chat'; text: string; team: boolean } | { type: 'trade'; deal: Deal; item: number };
export type HostEvent =
  | ({ type: 'kill' } & KillEvent)
  | { type: 'welcome'; id: number; epoch: number; map: string; seed: number; members: Member[] }
  | { type: 'reject'; reason: 'version' | 'full' | 'kicked' | 'friends' }
  | { type: 'members'; members: Member[] }
  | { type: 'map'; epoch: number; map: string; seed: number }
  | { type: 'chat'; from: number; text: string; team: boolean };

/** seq, teclas, yaw, pitch */
type PackedCommand = [number, number, number, number];
/** x, y, z, vx, vy, vz, flags, ticks no chão, fôlego, carro, rumo, derrapagem, turbo, invencível, rodando, banco, ticks pra fora da janela */
type PackedState = [number, number, number, number, number, number, number, number, number, number, number, number, number, number, number, number, number, number];
/** id, x, y, z, yaw, pitch, flags, arma na mão, rumo do carro, marcha (gear.ts), quanto do corpo tá pra fora da janela */
export type PackedOther = [number, number, number, number, number, number, number, number, number, number, number];
/** Só os carros fora da vaga ou estragados: qual, x, y, z, rumo, quem dirige mais um, bancos ocupados e o que quebrou. */
export type PackedCar = [index: number, x: number, y: number, z: number, yaw: number, driver: number, taken: number, damage: number];
/** Peça derrubada: qual (a posição em broken), pra que lado foi e com que força. */
export type Knock = [piece: number, way: number, force: number];
/** atirador, arma e depois x, y, z, superfície de cada projétil */
type PackedShot = number[];

export interface CommandMessage {
  epoch: number;
  ping: number;
  /** Tick do host que este cliente está vendo os outros. */
  seen: number;
  commands: PackedCommand[];
}

type PackedHit = [victim: number, damage: number, head: number];
type PackedHurt = [attacker: number, damage: number];
/** Tick em que saiu, tiros dos outros, quem este jogador acertou e quem acertou ele. */
export type News = [tick: number, shots: PackedShot[], hits: PackedHit[], hurts: PackedHurt[]];

export interface Snapshot {
  epoch: number;
  tick: number;
  /** Última entrada deste cliente que o host já processou. */
  ack: number;
  /** Sobe a cada respawn, com a mira inicial. */
  respawn: [count: number, yaw: number];
  self: number[] | null;
  others: PackedOther[];
  /** Tiros e acertos dos últimos envios. Repetem, caso um pacote se perca, e o convidado ignora o que já viu. */
  news: News[];
  /** Um bit por comida do mapa que já foi comida. */
  snacks: number;
  /** id, arma, x, y, z do que está voando. */
  flying: Placed[];
  /** id, arma, x, y, z do que explodiu agora há pouco. Repete em alguns snapshots, caso um se perca. */
  blasts: Placed[];
  /** O que está quebrado, pela posição na lista do mapa. */
  broken: number[];
  /** Do que tá em broken, o que não sumiu: foi derrubado. */
  knocks: Knock[];
  /** id, tipo, x, y, z do que caiu no chão. */
  drops: Placed[];
  match: MatchView | null;
  wrath: WrathView | null;
  bomb: BombView | null;
  /** Dinheiro e loja do casual. */
  shop: ShopView | null;
  /** id, arma, x, y, z do que foi largado no chão. */
  guns: Placed[];
  flags: FlagsView | null;
  pets: PackedPet[];
  cars: PackedCar[];
  /** Só no modo kart. */
  race: RaceView | null;
  /** Só nos backrooms. */
  nextbot: NextbotView | null;
  strollers: NextbotView[];
}

/** id, tipo e posição. */
export type Placed = [id: number, kind: number, x: number, y: number, z: number];

const KEYS = { forward: 1, back: 2, left: 4, right: 8, jump: 16, crouch: 32, walk: 64, sprint: 128, fire: 256, alt: 512, reload: 1024 };
/** A arma pedida ocupa os três bits depois destas teclas, e usar vem depois dela. */
const SLOT_SHIFT = 11;
const USE = 1 << 14;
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
    (input.use ? USE : 0) |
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
      use: (keys & USE) > 0,
      slot: (keys >> SLOT_SHIFT) & 7,
    },
  };
}

const GROUNDED = 1;
const CROUCHED = 2;
const WINDED = 4;
const DEAD = 8;
/** Usar estava apertado no tick anterior. O assento onde está sentado (mais um) vem nos bits depois deste. */
const USED = 16;
const SIT_SHIFT = 5;

export function packFlags(p: PlayerState, dead = false): number {
  return (p.grounded ? GROUNDED : 0) | (p.crouched ? CROUCHED : 0) | (dead ? DEAD : 0) | (p.usedLast ? USED : 0) | ((p.sitting + 1) << SIT_SHIFT);
}

export function unpackFlags(flags: number): { grounded: boolean; crouched: boolean; dead: boolean; sitting: number } {
  return { grounded: (flags & GROUNDED) > 0, crouched: (flags & CROUCHED) > 0, dead: (flags & DEAD) > 0, sitting: (flags >> SIT_SHIFT) - 1 };
}

function packState(p: PlayerState): PackedState {
  return [p.x, p.y, p.z, p.vx, p.vy, p.vz, packFlags(p) | (p.winded ? WINDED : 0), p.groundTicks, p.stamina, p.ride, p.heading, p.wheel, p.drift, p.boost, p.star, p.spin, p.seat, p.out];
}

function unpackState([x, y, z, vx, vy, vz, flags, groundTicks, stamina, ride, heading, wheel, drift, boost, star, spin, seat, out]: PackedState): PlayerState {
  const { grounded, crouched, sitting } = unpackFlags(flags);
  return { x, y, z, vx, vy, vz, grounded, crouched, winded: (flags & WINDED) > 0, groundTicks, stamina, sitting, usedLast: (flags & USED) > 0, ride, heading, wheel, drift, boost, star, spin, seat, out };
}

const STATE_LENGTH = 18;
const SELF_LENGTH = 44;
/** Começo da lista de armas dentro de self: vem logo depois da vida. */
const LOADOUT_AT = STATE_LENGTH + 1;

/** Tudo que o próprio jogador precisa pra refazer a previsão: corpo e arma. */
export function packSelf(p: PlayerState, c: CombatState): number[] {
  return [
    ...packState(p),
    c.health,
    ...c.loadout,
    c.slot,
    ...c.ammo,
    ...c.reserve,
    c.wait,
    c.reload,
    c.zoom,
    Number(c.fireHeld) + Number(c.altHeld) * 2,
    c.shots,
    c.spray,
    c.kickPitch,
    c.kickYaw,
    c.charge,
  ];
}

export function unpackSelf(data: readonly number[]): { player: PlayerState; combat: CombatState } {
  const rest = data.slice(LOADOUT_AT);
  const take = (count: number) => rest.splice(0, count);
  const loadout = take(SLOTS) as unknown as Loadout;
  const [slot] = take(1);
  const ammo = take(SLOTS);
  const reserve = take(SLOTS);
  const [wait, reload, zoom, held, shots, spray, kickPitch, kickYaw, charge] = rest;
  return {
    player: unpackState(data.slice(0, STATE_LENGTH) as PackedState),
    combat: {
      health: data[STATE_LENGTH],
      loadout,
      slot: slot as Slot,
      ammo,
      reserve,
      wait,
      reload,
      zoom,
      fireHeld: (held & 1) > 0,
      altHeld: (held & 2) > 0,
      shots,
      spray,
      kickPitch,
      kickYaw,
      charge,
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

export const packHit = ({ victim, damage, head }: HitEvent): PackedHit => [victim, damage, Number(head)];
export const packHurt = ({ attacker, damage }: HurtEvent): PackedHurt => [attacker, damage];

/** Tira caracteres de controle e de direção, que bagunçam a lista. */
function cleanText(value: unknown, length: number): string {
  const text = typeof value === 'string' ? value.slice(0, length * 4) : '';
  return text.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').trim().slice(0, length);
}

export const cleanName = (name: unknown): string => cleanText(name, NAME_LENGTH) || 'sem nome';
export const cleanChat = (text: unknown): string => cleanText(text, CHAT_LENGTH);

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
  return { type: 'hello', version: data.version, name: cleanName(data.name), character: cleanCharacter(data.character), ticket: cleanTicket(data.ticket) };
}

function cleanTicket(ticket: unknown): string | null {
  return typeof ticket === 'string' && /^[0-9a-f]{48}$/.test(ticket) ? ticket : null;
}

const count = (value: unknown) => (Number.isFinite(value) ? Math.max(0, Math.round(value as number)) : 0);

function readMembers(data: unknown): Member[] | null {
  if (!Array.isArray(data) || data.length > MAX_PLAYERS || !data.every(isRecord)) return null;
  return data.map((m) => ({
    id: count(m.id),
    name: cleanName(m.name),
    team: m.team === 'red' ? 'red' : 'blue',
    character: cleanCharacter(m.character),
    verified: m.verified === true,
    playing: m.playing === true,
    ping: count(m.ping),
    kills: count(m.kills),
    deaths: count(m.deaths),
  }));
}

const REASONS = ['version', 'full', 'kicked', 'friends'] as const;

/** O convidado também desconfia: um host modificado não pode quebrar o jogo dos outros. */
export function readHostEvent(data: unknown): HostEvent | null {
  if (!isRecord(data)) return null;
  const match = { epoch: count(data.epoch), map: String(data.map).slice(0, 20), seed: count(data.seed) };
  switch (data.type) {
    case 'welcome': {
      const members = readMembers(data.members);
      return members && { type: 'welcome', id: count(data.id), members, ...match };
    }
    case 'members': {
      const members = readMembers(data.members);
      return members && { type: 'members', members };
    }
    case 'map':
      return { type: 'map', ...match };
    case 'chat': {
      const text = cleanChat(data.text);
      return text ? { type: 'chat', from: count(data.from), text, team: data.team === true } : null;
    }
    case 'reject':
      return { type: 'reject', reason: REASONS.find((reason) => reason === data.reason) ?? 'full' };
    case 'kill':
      if (!WEAPONS[data.weapon as number]) return null;
      return { type: 'kill', killer: count(data.killer), victim: count(data.victim), weapon: data.weapon as number, head: data.head === true, picture: PICTURES[data.picture as number] ? (data.picture as number) : undefined };
    default:
      return null;
  }
}

const MAX_PLACED = 80;
const MAX_CARS = 30;
const MAX_KNOCKS = 200;

function isPlaced(data: unknown, kinds: number): boolean {
  return Array.isArray(data) && data.length <= MAX_PLACED && data.every((entry) => isNumbers(entry, 5) && Number.isInteger(entry[1]) && entry[1] >= 0 && entry[1] < kinds);
}

function isShop(data: unknown): data is ShopView {
  if (!Array.isArray(data) || data.length !== 3) return false;
  const [self, wallets, bought] = data;
  return isNumbers(self, SHOP_SELF_LENGTH) && Array.isArray(wallets) && wallets.length <= MAX_PLAYERS && wallets.every((wallet) => isNumbers(wallet, 2)) && Array.isArray(bought) && bought.every(Number.isInteger);
}

/** Pedido de loja de um convidado, ou null se não faz sentido. */
export function readTrade({ deal, item }: { deal?: unknown; item?: unknown }): { deal: Deal; item: number } | null {
  const known = DEALS.find((one) => one === deal);
  return known && Number.isInteger(item) ? { deal: known, item: item as number } : null;
}

function isNews(data: unknown): data is News {
  if (!Array.isArray(data) || data.length !== 4 || !Number.isInteger(data[0])) return false;
  const isRows = (list: unknown): list is number[][] => Array.isArray(list) && list.every((row) => Array.isArray(row) && row.every(Number.isFinite));
  return data.slice(1).every(isRows) && (data[1] as number[][]).every((shot) => WEAPONS[shot[1]] !== undefined);
}

export function readSnapshot(data: unknown): Snapshot | null {
  if (!isRecord(data) || !Number.isFinite(data.tick) || !Number.isFinite(data.epoch) || !Number.isFinite(data.ack)) return null;
  if (!Number.isInteger(data.snacks) || !Array.isArray(data.broken) || !data.broken.every(Number.isInteger)) return null;
  if (!isPlaced(data.flying, WEAPONS.length) || !isPlaced(data.blasts, WEAPONS.length) || !isPlaced(data.drops, DROPS.length)) return null;
  if (!(data.wrath === null || (isNumbers(data.wrath, WRATH_LENGTH) && SKY_BODIES[data.wrath[1]] !== undefined))) return null;
  if (!(data.bomb === null || isNumbers(data.bomb, BOMB_LENGTH))) return null;
  if (!(data.shop === null || isShop(data.shop)) || !isPlaced(data.guns, WEAPONS.length)) return null;
  if (!Array.isArray(data.pets) || data.pets.length > MAX_PLACED || !data.pets.every((pet) => isNumbers(pet, PET_LENGTH) && FISH[pet[1]] !== undefined)) return null;
  if (!(data.flags === null || isNumbers(data.flags, FLAGS_LENGTH))) return null;
  if (!(data.match === null || isNumbers(data.match, MATCH_LENGTH))) return null;
  if (!isNumbers(data.respawn, 2) || !(data.self === null || isNumbers(data.self, SELF_LENGTH))) return null;
  if (!Array.isArray(data.others) || !data.others.every((o) => isNumbers(o, 11) && WEAPONS[o[7]] !== undefined)) return null;
  if (data.self && !isNumbers(data.self.slice(LOADOUT_AT, LOADOUT_AT + SLOTS).filter((w: number) => WEAPONS[w]), SLOTS)) return null;
  if (!(data.nextbot === null || isNumbers(data.nextbot, NEXTBOT_LENGTH))) return null;
  if (!Array.isArray(data.strollers) || data.strollers.length > ROAMER_PICTURES.length || !data.strollers.every((one) => isNumbers(one, NEXTBOT_LENGTH) && ROAMER_PICTURES[one[3]] !== undefined)) return null;
  if (!(data.race === null || isRaceView(data.race))) return null;
  if (!Array.isArray(data.cars) || data.cars.length > MAX_CARS || !data.cars.every((car) => isNumbers(car, 8))) return null;
  if (!Array.isArray(data.knocks) || data.knocks.length > MAX_KNOCKS || !data.knocks.every((knock) => isNumbers(knock, 3))) return null;
  if (!Array.isArray(data.news) || !data.news.every(isNews)) return null;
  return data as unknown as Snapshot;
}
