import { COMBAT, PLAYER, RUN_SPEED, TICK_RATE } from './config';
import { aimRay, type BodyPart, type Ray } from './hitscan';
import { LEAN } from './cabin';
import { isRiding } from './drive';
import { heightOf } from './player';
import type { PlayerInput, PlayerState } from './types';
import { FIRST_CONSUMABLE, isSelfServed, MELEE, WEAPONS, type Loadout, type Slot, type Weapon } from './weapons';

export interface CombatState {
  health: number;
  loadout: Loadout;
  slot: Slot;
  /** Balas no pente e na reserva, por lugar. A faca não usa. */
  ammo: number[];
  reserve: number[];
  /** Ticks até poder atirar de novo. */
  wait: number;
  /** Ticks que faltam pra recarga acabar. */
  reload: number;
  /** 0 sem luneta, 1 primeira aproximação, 2 segunda. */
  zoom: number;
  /** Botões já apertados no tick anterior. */
  fireHeld: boolean;
  altHeld: boolean;
  /** Tiros dados na vida. Vira a semente do espalhamento, igual nos dois lados. */
  shots: number;
  /** Quantos tiros seguidos, pro recuo crescer. */
  spray: number;
  kickPitch: number;
  kickYaw: number;
  /** Ticks puxando o arco. */
  charge: number;
}

/** Um aperto de gatilho. Escopeta tem vários raios. */
export interface Shot {
  weapon: number;
  heavy: boolean;
  rays: Ray[];
  /** De 0 a 1: quanto o arco foi puxado. O resto atira sempre com 1. */
  power: number;
}

export function createCombat(loadout: Loadout): CombatState {
  const of = (key: 'mag' | 'reserve') => loadout.map((index) => WEAPONS[index][key]);
  return {
    health: COMBAT.health,
    loadout,
    slot: firstSlot(loadout),
    ammo: of('mag'),
    reserve: of('reserve'),
    wait: ticks(WEAPONS[loadout[firstSlot(loadout)]].draw),
    reload: 0,
    zoom: 0,
    fireHeld: false,
    altHeld: false,
    shots: 0,
    spray: 0,
    kickPitch: 0,
    kickYaw: 0,
    charge: 0,
  };
}

/** Ticks entre um tiro e outro. */
export const ticksPerShot = (rpm: number) => Math.round((TICK_RATE * 60) / rpm);
const ticks = (seconds: number) => Math.round(seconds * TICK_RATE);

export function currentWeapon(c: CombatState): Weapon {
  return WEAPONS[c.loadout[c.slot]];
}

/** Quanto a arma deixa andar: peso, e mais devagar ainda com a luneta. */
export function carrySpeed(c: CombatState): number {
  const { speed, scope } = currentWeapon(c);
  const aiming = c.zoom > 0 || c.charge > 0;
  return speed * (aiming ? (scope ? COMBAT.scopeSpeed : COMBAT.aimSpeed) : 1);
}

/** Aleatório de 0 a 1 que depende só dos números dados. */
function noise(a: number, b: number): number {
  let t = Math.imul(a + 1, 0x9e3779b1) ^ Math.imul(b + 1, 0x85ebca6b);
  t = Math.imul(t ^ (t >>> 15), 0x2c1b3c6d);
  t = Math.imul(t ^ (t >>> 12), 0x297a2d39);
  return ((t ^ (t >>> 15)) >>> 0) / 4294967296;
}

/** Abertura da mira agora, em radianos. A cruz do HUD usa o mesmo número. */
export function spreadOf(c: CombatState, p: PlayerState): number {
  const weapon = currentWeapon(c);
  const focus = c.zoom === 0 ? 1 : weapon.scope ? COMBAT.scopeSpread : COMBAT.aimSpread;
  const pace = Math.min(1.3, Math.hypot(p.vx, p.vz) / RUN_SPEED) * (p.ride >= 0 ? LEAN.shake : 1);
  // Abaixo da velocidade de andar em silêncio ainda dá pra mirar bem.
  const moving = (Math.max(0, pace - 0.35) / 0.65) * weapon.moveSpread * COMBAT.moveSpread;
  const air = p.grounded ? 0 : weapon.moveSpread * COMBAT.airSpread;
  // Mirar também ajuda em movimento, só que menos.
  const steady = (1 + focus) / 2;
  const spray = Math.min(c.spray, 10) * weapon.spread * 0.12;
  return (weapon.spread * focus + (moving + air) * steady + spray) * (p.crouched && p.grounded ? COMBAT.crouchSpread : 1);
}

export function eyeOf(p: PlayerState): number {
  return p.y + heightOf(p) - PLAYER.eyeBelowTop;
}

function fire(c: CombatState, p: PlayerState, input: PlayerInput, pitch: number, heavy: boolean, power = 1): Shot {
  const weapon = currentWeapon(c);
  const spread = spreadOf(c, p);
  const rays = Array.from({ length: weapon.pellets }, (_, i) => {
    const angle = noise(c.shots, i * 2) * Math.PI * 2;
    const radius = Math.sqrt(noise(c.shots, i * 2 + 1)) * spread;
    return aimRay(
      p.x,
      eyeOf(p),
      p.z,
      input.yaw + c.kickYaw + Math.cos(angle) * radius,
      pitch + c.kickPitch + Math.sin(angle) * radius,
    );
  });
  c.shots++;
  c.wait = ticksPerShot(weapon.rpm) * (heavy ? COMBAT.heavyKnifeWait : 1);
  if (weapon.slot !== MELEE) {
    c.ammo[c.slot]--;
    c.kickPitch += weapon.kick * (1 + Math.min(c.spray, 10) * 0.06);
    c.kickYaw += weapon.sway * Math.sin(c.spray * 0.75) * Math.min(1, 0.3 + c.spray * 0.12);
    c.spray++;
    if (weapon.burst > 0 && c.spray >= weapon.burst) {
      c.wait = ticks(weapon.rest);
      c.spray = 0;
    }
    if (weapon.zoom.length > 1) c.zoom = 0;
  }
  return { weapon: c.loadout[c.slot], heavy, rays, power };
}

function spent(c: CombatState, slot: Slot): boolean {
  return slot >= FIRST_CONSUMABLE && c.ammo[slot] + c.reserve[slot] === 0;
}

/** Lugar vago repete uma arma que já está em outro. Ela vale no lugar do tipo dela, ou no primeiro em que aparece. */
function vacantIn(loadout: Loadout, slot: number): boolean {
  const home = WEAPONS[loadout[slot]].slot;
  return (loadout[home] === loadout[slot] ? home : loadout.indexOf(loadout[slot])) !== slot;
}

export const isVacant = ({ loadout }: Pick<CombatState, 'loadout'>, slot: number) => vacantIn(loadout, slot);

const firstSlot = (loadout: Loadout): Slot => ([0, 1, 2] as const).find((slot) => !vacantIn(loadout, slot)) ?? MELEE;

/** Põe uma arma no lugar dela, ou tira, com null. Arma de fogo nova já vem pra mão. */
export function equip(c: CombatState, slot: Slot, gun: { weapon: number; ammo: number; reserve: number } | null): void {
  const put = (list: readonly number[], value: number) => list.map((old, i) => (i === slot ? value : old));
  c.loadout = put(c.loadout, gun?.weapon ?? c.loadout[MELEE]) as unknown as Loadout;
  c.ammo = put(c.ammo, gun?.ammo ?? 0);
  c.reserve = put(c.reserve, gun?.reserve ?? 0);
  const next = gun && slot < MELEE && slot <= c.slot ? slot : isVacant(c, c.slot) ? firstSlot(c.loadout) : c.slot;
  if (next === c.slot && next !== slot) return;
  c.slot = next;
  c.zoom = c.reload = c.spray = c.charge = 0;
  c.wait = ticks(currentWeapon(c).draw);
}

function select(c: CombatState, slot: Slot): void {
  if (slot === c.slot || isVacant(c, slot) || spent(c, slot)) return;
  // O descanso do golpe vale mesmo trocando de arma, senão trocar e voltar batia mais rápido.
  const tired = currentWeapon(c).kind === 'faca' ? c.wait : 0;
  c.slot = slot;
  c.zoom = 0;
  c.reload = 0;
  c.spray = 0;
  c.charge = 0;
  c.wait = Math.max(tired, ticks(currentWeapon(c).draw));
}

function canReload(c: CombatState): boolean {
  return c.reload === 0 && c.ammo[c.slot] < currentWeapon(c).mag && c.reserve[c.slot] > 0;
}

/**
 * Avança a arma em um tick. Como stepPlayer, roda igual no host e no cliente:
 * o cliente usa pra mostrar o tiro na hora, o host usa pra valer.
 */
export function stepCombat(c: CombatState, p: PlayerState, input: PlayerInput, pitch: number): Shot | null {
  const settle = c.wait > 0 ? COMBAT.kickDecayFiring : COMBAT.kickDecay;
  c.kickPitch *= settle;
  c.kickYaw *= settle;
  if (c.wait > 0) c.wait--;
  else c.spray = Math.max(0, c.spray - COMBAT.sprayRecovery);
  if (c.health <= 0) return null;

  if (input.slot > 0) select(c, (input.slot - 1) as Slot);
  const weapon = currentWeapon(c);

  if (c.reload > 0 && --c.reload === 0) {
    const loaded = Math.min(weapon.mag - c.ammo[c.slot], c.reserve[c.slot]);
    c.ammo[c.slot] += loaded;
    c.reserve[c.slot] -= loaded;
  }
  const clicked = input.alt && !c.altHeld;
  if (c.reload > 0) c.zoom = 0;
  else if (weapon.zoom.length > 1) c.zoom = clicked ? (c.zoom + 1) % (weapon.zoom.length + 1) : c.zoom;
  else c.zoom = input.alt && weapon.zoom.length === 1 ? 1 : 0;

  const pulled = input.fire && (weapon.auto || !c.fireHeld);
  const heavy = weapon.slot === MELEE && input.alt;
  c.fireHeld = input.fire;
  c.altHeld = input.alt;

  const empty = weapon.slot !== MELEE && c.ammo[c.slot] === 0;
  const ready = c.wait === 0 && c.reload === 0 && !empty;
  const shot = !ready ? null : weapon.charge > 0 ? draw(c, p, input, pitch) : pulled || heavy ? trigger(c, p, input, pitch, heavy) : null;

  if ((input.reload || (empty && c.wait === 0)) && weapon.slot !== MELEE && canReload(c)) {
    c.reload = ticks(weapon.reload);
    c.zoom = c.spray = c.charge = 0;
  }
  if (c.wait === 0 && spent(c, c.slot)) select(c, firstSlot(c.loadout));
  return shot;
}

/** Arco: segurar puxa, soltar atira. */
function draw(c: CombatState, p: PlayerState, input: PlayerInput, pitch: number): Shot | null {
  const full = ticks(currentWeapon(c).charge);
  if (input.fire) {
    c.charge = Math.min(full, c.charge + 1);
    return null;
  }
  const power = c.charge / full;
  c.charge = 0;
  return power >= COMBAT.minCharge ? fire(c, p, input, pitch, false, power) : null;
}

/** Joga a pessoa pra onde ela olha, com um pulinho junto pra sair do chão. */
function leap(p: PlayerState, { dx, dy, dz }: Ray, speed: number): void {
  p.vx += dx * speed;
  p.vy = Math.max(0, p.vy) + dy * speed * COMBAT.dashLift + COMBAT.dashHop;
  p.vz += dz * speed;
  p.grounded = false;
}

/** Apertou o gatilho: come, bebe ou atira. */
function trigger(c: CombatState, p: PlayerState, input: PlayerInput, pitch: number, heavy: boolean): Shot | null {
  const weapon = currentWeapon(c);
  if (isSelfServed(weapon)) {
    if (weapon.heal > 0 && c.health >= COMBAT.health) return null;
    if (weapon.dash > 0 && (isRiding(p) || p.sitting >= 0)) return null;
    c.health = Math.min(COMBAT.health, c.health + weapon.heal);
    if (weapon.rush > 0) p.boost = ticks(weapon.rush);
    if (weapon.dash > 0) leap(p, aimRay(0, 0, 0, input.yaw, pitch), weapon.dash);
    c.ammo[c.slot]--;
    c.wait = ticks(0.4);
    return null;
  }
  return fire(c, p, input, pitch, heavy);
}

const LEGS = 0.75;

export function damageOf(shot: Pick<Shot, 'weapon' | 'heavy'>, part: BodyPart, distance: number): number {
  const weapon = WEAPONS[shot.weapon];
  if (weapon.slot === MELEE) return weapon.damage * (shot.heavy ? COMBAT.heavyKnife : 1) * (part === 'head' ? 1.5 : 1);
  const far = Math.min(1, distance / 40);
  const scale = part === 'head' ? weapon.head : part === 'legs' ? LEGS : 1;
  return weapon.damage * scale * (1 - (1 - weapon.falloff) * far);
}
