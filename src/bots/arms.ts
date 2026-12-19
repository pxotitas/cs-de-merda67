import { currentWeapon, type CombatState } from '../sim/combat';
import { weaponIndex, WEAPONS, type Loadout, type Projectile } from '../sim/weapons';

const kit = (primary: string, melee = 'peixeira'): Loadout => [weaponIndex(primary), weaponIndex('cuspideira'), weaponIndex(melee), weaponIndex('abacate'), weaponIndex('marmita')];
/** Só arma que acerta na hora: rojão e arco pedem outro jeito de mirar. */
export const BOT_KITS: readonly Loadout[] = [kit('cabuloso'), kit('costureira'), kit('sai-da-frente', 'cutelo'), kit('quatro-queijos', 'canivete')];

export const GRENADE = 3;
export const SNACK_BOX = 4;

/** Tecla de cada lugar do kit. */
export const keyFor = (slot: number) => slot + 1;

export const hasAmmo = (c: CombatState, slot: number) => c.ammo[slot] + c.reserve[slot] > 0;
export const needsReload = (c: CombatState, share: number) => {
  const { mag } = currentWeapon(c);
  return mag > 0 && c.slot < 2 && c.reserve[c.slot] > 0 && c.ammo[c.slot] <= mag * share;
};

/** A arma de brigar: principal, depois pistola, depois faca. */
export function bestSlot(c: CombatState, close: boolean): number {
  if (close && c.ammo[0] === 0 && c.ammo[1] > 0) return 1;
  if (hasAmmo(c, 0)) return 0;
  return hasAmmo(c, 1) ? 1 : 2;
}

/** De onde ele gosta de brigar com a arma que está na mão. */
export function rangeOf(c: CombatState): readonly [near: number, far: number] {
  switch (currentWeapon(c).kind) {
    case 'faca': return [0, 1.2];
    case 'escopeta': return [2, 7];
    case 'submetralhadora': return [4, 13];
    case 'pistola': return [5, 14];
    default: return [8, 24];
  }
}

/** Ângulo pra granada cair a esta distância e altura, ou null se não alcança. */
export function lobPitch({ speed, gravity }: Projectile, distance: number, rise: number): number | null {
  const square = speed * speed;
  const root = square * square - gravity * (gravity * distance * distance + 2 * rise * square);
  return root < 0 ? null : Math.atan2(square - Math.sqrt(root), gravity * distance);
}

export const grenadeOf = (c: CombatState) => WEAPONS[c.loadout[GRENADE]].projectile;
