import type { Point } from '../combat/blast';
import { LooseGuns, type LooseGun } from '../combat/looseGuns';
import type { GameMap, Team } from '../map/types';
import { ATTACK_SIDE } from '../map/sites';
import { createCombat, equip, isVacant, type CombatState } from '../sim/combat';
import { SHOP, TICK_RATE } from '../sim/config';
import { FULL_VEST, GEAR, priceOf, type Armor } from '../sim/prices';
import type { PlayerState, World } from '../sim/types';
import { FIRST_CONSUMABLE, MELEE, weaponIndex, WEAPONS, type Loadout, type Slot } from '../sim/weapons';
import { Economy, MONEY, type Outcome, type Purse } from './economy';

export const DEALS = ['buy', 'sell', 'drop'] as const;
export type Deal = (typeof DEALS)[number];

/** dinheiro, colete, capacete, alicate, segundos de loja aberta pra esta pessoa (0 fechada) e quanto o time ganha se perder. */
export type ShopSelf = [money: number, vest: number, helmet: number, pliers: number, seconds: number, loss: number];
/** A própria pessoa, o dinheiro do time (id e quanto) e o que ainda dá pra devolver. */
export type ShopView = [self: ShopSelf, wallets: [id: number, money: number][], bought: number[]];
export const SHOP_SELF_LENGTH = 6;

export interface Trooper {
  id: number;
  team: Team;
  combat: CombatState;
  body: PlayerState;
  yaw: number;
  using: boolean;
}

const STARTER = weaponIndex('cuspideira');
const other = (team: Team): Team => (team === 'blue' ? 'red' : 'blue');
const isFull = ({ ammo, reserve, loadout }: CombatState, slot: number) => ammo[slot] + reserve[slot] >= WEAPONS[loadout[slot]].mag + WEAPONS[loadout[slot]].reserve;
const ahead = ({ x, y, z }: Point, yaw: number): Point => ({ x: x - Math.sin(yaw) * SHOP.toss, y, z: z - Math.cos(yaw) * SHOP.toss });

/** A loja, o dinheiro e as armas no chão do casual. Só o host usa. */
export class Casual {
  readonly guns: LooseGuns;
  private readonly economy = new Economy();
  private shutsAt = 0;
  private attackers: Team = ATTACK_SIDE;
  /** Quem já estava segurando a tecla de usar, pra trocar de arma uma vez por aperto. */
  private readonly held = new Set<number>();

  constructor(private readonly map: GameMap, world: World) {
    this.guns = new LooseGuns(world);
  }

  /** De que lado do mapa este time nasce. */
  sideOf(team: Team): Team {
    return this.attackers === ATTACK_SIDE ? team : other(team);
  }

  /** Começou um round. Na troca de lado e na partida nova, o dinheiro também recomeça. */
  open(attackers: Team, tick: number, fromZero: boolean): void {
    this.attackers = attackers;
    this.shutsAt = tick + SHOP.freezeTicks + SHOP.openTicks;
    this.guns.clear();
    if (fromZero) this.economy.reset();
    else this.economy.closeTill();
  }

  /** Com o que a pessoa nasce: quem sobreviveu fica com tudo, e quem morreu volta de pistola. */
  outfit(id: number, melee: number, before: CombatState | null): CombatState {
    if (!before) {
      this.economy.strip(id);
      return createCombat([melee, STARTER, melee, melee, melee]);
    }
    const kept = { ...createCombat(before.loadout.map((weapon) => (weapon === before.loadout[MELEE] ? melee : weapon)) as unknown as Loadout) };
    for (const slot of [3, 4]) {
      kept.ammo[slot] = before.ammo[slot];
      kept.reserve[slot] = before.reserve[slot];
      if (kept.ammo[slot] + kept.reserve[slot] === 0) equip(kept, slot as Slot, null);
    }
    return kept;
  }

  armorOf(id: number): Armor {
    return this.economy.of(id).armor;
  }

  hasPliers(id: number): boolean {
    return this.economy.of(id).pliers;
  }

  killed(killer: number | null, weapon: number, victim: Trooper, tick: number): void {
    if (killer !== null) this.economy.killed(killer, weapon);
    const { combat, body } = victim;
    const best = ([0, 1] as const).find((slot) => !isVacant(combat, slot) && combat.loadout[slot] !== STARTER);
    if (best !== undefined) this.toss(victim, best, body, tick);
    this.economy.strip(victim.id);
  }

  planted(id: number): void {
    this.economy.pay(id, MONEY.plant);
  }

  defused(id: number): void {
    this.economy.pay(id, MONEY.defuse);
  }

  finish(outcome: Outcome, players: readonly { id: number; team: Team; alive: boolean }[]): void {
    this.economy.finish(outcome, players);
  }

  forget(id: number): void {
    this.economy.forget(id);
    this.held.delete(id);
  }

  private secondsFor({ team, body, combat }: Trooper, tick: number): number {
    const home = this.map.spawns.find((spawn) => spawn.team === this.sideOf(team))!;
    const close = combat.health > 0 && Math.hypot(body.x - home.x, body.z - home.z) < SHOP.reach;
    return close ? Math.max(0, Math.ceil((this.shutsAt - tick) / TICK_RATE)) : 0;
  }

  trade(deal: Deal, item: number, who: Trooper, tick: number): boolean {
    if (who.combat.health <= 0) return false;
    if (deal === 'drop') return this.dropHeld(who, tick);
    if (this.secondsFor(who, tick) === 0) return false;
    const purse = this.economy.of(who.id);
    return deal === 'buy' ? this.buy(item, who, purse, tick) : this.sell(item, who, purse);
  }

  private buy(item: number, who: Trooper, purse: Purse, tick: number): boolean {
    const price = priceOf(item, purse.armor);
    if (price === null || price > purse.money) return false;
    if (!(item < 0 ? this.wearGear(item, who, purse) : this.takeGun(item, who, purse, tick))) return false;
    purse.money -= price;
    purse.bought.set(item, (purse.bought.get(item) ?? 0) + price);
    return true;
  }

  private wearGear(item: number, { team }: Trooper, purse: Purse): boolean {
    const { armor } = purse;
    if (item === GEAR.pliers) {
      if (purse.pliers || team === this.attackers) return false;
      purse.pliers = true;
      return true;
    }
    if (armor.vest >= FULL_VEST && (item === GEAR.vest || armor.helmet)) return false;
    armor.vest = FULL_VEST;
    if (item === GEAR.helmet) armor.helmet = true;
    return true;
  }

  private takeGun(item: number, who: Trooper, purse: Purse, tick: number): boolean {
    const { combat, body } = who;
    const { slot, mag, reserve } = WEAPONS[item];
    const same = !isVacant(combat, slot) && combat.loadout[slot] === item;
    if (same && (slot < FIRST_CONSUMABLE || isFull(combat, slot))) return false;
    if (slot >= FIRST_CONSUMABLE) {
      if (same) combat.ammo[slot] === 0 ? (combat.ammo[slot] = 1) : combat.reserve[slot]++;
      else this.swapOut(who, slot, purse, tick);
      if (!same) equip(combat, slot, { weapon: item, ammo: 1, reserve: 0 });
      return true;
    }
    this.swapOut(who, slot, purse, tick, body);
    equip(combat, slot, { weapon: item, ammo: mag, reserve });
    return true;
  }

  /** O que estava no lugar volta pra loja se foi comprado agora. Se não, vai pro chão. */
  private swapOut(who: Trooper, slot: Slot, purse: Purse, tick: number, at: Point = who.body): void {
    // A pistola do começo é de graça: no chão só atrapalharia.
    if (isVacant(who.combat, slot) || who.combat.loadout[slot] === STARTER) return;
    if (!this.sell(who.combat.loadout[slot], who, purse)) this.toss(who, slot, at, tick);
  }

  private sell(item: number, { combat }: Trooper, purse: Purse): boolean {
    const paid = purse.bought.get(item);
    if (paid === undefined) return false;
    if (item === GEAR.pliers) purse.pliers = false;
    else if (item < 0) {
      if (purse.armor.vest < FULL_VEST) return false;
      if (item === GEAR.helmet) purse.armor.helmet = false;
      // O capacete avulso foi comprado por cima de um colete que já era da pessoa.
      if (item === GEAR.vest || paid === priceOf(GEAR.helmet, { vest: 0, helmet: false })) purse.armor.vest = 0;
      if (purse.armor.vest === 0) purse.armor.helmet = false;
    } else {
      const { slot } = WEAPONS[item];
      if (combat.loadout[slot] !== item || (slot < FIRST_CONSUMABLE && !isFull(combat, slot))) return false;
      equip(combat, slot, null);
    }
    purse.money += paid;
    purse.bought.delete(item);
    return true;
  }

  private toss({ id, combat }: Trooper, slot: Slot, at: Point, tick: number): void {
    const weapon = combat.loadout[slot];
    this.guns.drop({ weapon, ammo: combat.ammo[slot], reserve: combat.reserve[slot], owner: id }, at, tick);
    equip(combat, slot, null);
    this.economy.of(id).bought.delete(weapon);
  }

  private dropHeld(who: Trooper, tick: number): boolean {
    const { slot } = who.combat;
    if (slot === MELEE || isVacant(who.combat, slot)) return false;
    this.toss(who, slot, ahead(who.body, who.yaw), tick);
    return true;
  }

  /** Passou por cima com o lugar vago, pega. Com a mão ocupada, só trocando com a tecla de usar. */
  step(tick: number, troopers: readonly Trooper[]): void {
    for (const who of troopers) {
      const { id, combat, body, using } = who;
      const tapped = using && !this.held.has(id);
      if (using) this.held.add(id);
      else this.held.delete(id);
      const gun = combat.health > 0 ? this.guns.near(id, body, tick) : undefined;
      if (!gun) continue;
      const { slot } = WEAPONS[gun.weapon];
      const vacant = isVacant(combat, slot) || combat.ammo[slot] + combat.reserve[slot] === 0;
      if (vacant || (tapped && combat.loadout[slot] !== gun.weapon)) this.pick(gun, who, vacant, tick);
    }
  }

  private pick(gun: LooseGun, who: Trooper, vacant: boolean, tick: number): void {
    const { slot } = WEAPONS[gun.weapon];
    this.guns.take(gun);
    if (!vacant) this.toss(who, slot, who.body, tick);
    equip(who.combat, slot, gun);
  }

  view(who: Trooper, allies: readonly number[], tick: number): ShopView {
    const { money, armor, pliers, bought } = this.economy.of(who.id);
    const self: ShopSelf = [money, Math.ceil(armor.vest), Number(armor.helmet), Number(pliers), this.secondsFor(who, tick), this.economy.lossOf(who.team)];
    return [self, allies.map((id) => [id, this.economy.of(id).money]), [...bought.keys()]];
  }
}
