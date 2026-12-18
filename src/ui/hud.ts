import { currentWeapon, ticksPerShot, type CombatState } from '../sim/combat';
import { TICK_RATE, UNITS_PER_METER } from '../sim/config';
import { FIRST_CONSUMABLE, MELEE, WEAPONS } from '../sim/weapons';
import type { PlayerState } from '../sim/types';
import { find } from './dom';
import type { Settings } from './settings';

const LOW_HEALTH = 30;
const LOW_AMMO = 0.25;

/** Escreve só quando muda: mexer no DOM todo quadro custa caro. */
function text(element: Element, value: string): void {
  if (element.textContent !== value) element.textContent = value;
}

export class Hud {
  private readonly root = find<HTMLElement>('#hud');
  private readonly crosshair = find<SVGElement>('#crosshair');
  private readonly scope = find<HTMLElement>('#scope');
  private readonly speed = find<HTMLElement>('#speed');
  private readonly radar = find<HTMLElement>('#radar');
  private readonly stamina = find<HTMLElement>('#stamina');
  private readonly breath = find<HTMLElement>('#stamina i');
  private readonly health = find<HTMLElement>('#health');
  private readonly healthNumber = find<HTMLElement>('#health strong');
  private readonly healthBar = find<HTMLElement>('#health i');
  private readonly weaponName = find<HTMLElement>('#weapon-name');
  private readonly ammo = find<HTMLElement>('#ammo');
  private readonly loaded = find<HTMLElement>('#ammo strong');
  private readonly reserve = find<HTMLElement>('#ammo span');
  private readonly slots = [...document.querySelectorAll<HTMLLIElement>('#slots li')];
  private readonly vitals = find<HTMLElement>('#vitals');
  private readonly pull = find<HTMLElement>('#pull');
  private readonly pullBar = find<HTMLElement>('#pull i');
  private readonly marks = ['#crosshair', '#hitmarker', '#pull'].map((id) => find<HTMLElement>(id));
  private shownPoint = '';
  private gap = 0;
  private shownGap = -1;
  private shownStamina = 1;
  private shownHealth = -1;
  private shownLoadout = '';

  constructor(private readonly icons: readonly string[]) {}

  apply({ radar, speedometer }: Settings): void {
    this.radar.hidden = !radar;
    this.speed.hidden = !speedometer;
  }

  /** spread: abertura da mira em pixels da tela. */
  update(player: PlayerState, combat: CombatState, spread: number, dt: number): void {
    this.aim(combat, spread, dt);
    this.vitals.hidden = combat.health <= 0;
    this.showPull(combat);
    this.updateHealth(combat.health);
    this.updateWeapon(combat);
    this.updateStamina(player);
    text(this.speed, String(Math.round(Math.hypot(player.vx, player.vz) * UNITS_PER_METER)));
  }

  /** Onde a bala vai parar, em pixels a partir do centro. null: no centro mesmo. */
  point(at: { x: number; y: number } | 'hidden' | null): void {
    this.root.classList.toggle('blind', at === 'hidden');
    const { x, y } = at === 'hidden' || at === null ? { x: 0, y: 0 } : at;
    const shown = `${y.toFixed(1)}px 0 0 ${x.toFixed(1)}px`;
    if (shown === this.shownPoint) return;
    this.shownPoint = shown;
    for (const mark of this.marks) mark.style.margin = shown;
  }

  private aim(combat: CombatState, spread: number, dt: number): void {
    const weapon = currentWeapon(combat);
    const scoped = combat.zoom > 0 && weapon.scope;
    this.scope.hidden = !scoped;
    // Sniper sem luneta não tem mira, senão ninguém usaria a luneta.
    this.root.classList.toggle('scoped', scoped || weapon.kind === 'sniper' || combat.health <= 0);
    this.gap += (Math.min(60, spread * 0.6) - this.gap) * (1 - Math.exp(-22 * dt));
    const gap = Math.round(this.gap * 2) / 2;
    if (gap !== this.shownGap) this.crosshair.style.setProperty('--gap', `${gap}px`);
    this.shownGap = gap;
  }

  private updateHealth(value: number): void {
    if (value === this.shownHealth) return;
    const healed = this.shownHealth > 0 && value > this.shownHealth;
    this.shownHealth = value;
    if (healed) this.health.animate({ transform: ['scale(1.25)', 'scale(1.1)', 'none'] }, { duration: 260, easing: 'steps(4)' });
    text(this.healthNumber, String(value));
    this.healthBar.style.transform = `scaleX(${value / 100})`;
    this.health.classList.toggle('low', value <= LOW_HEALTH);
  }

  /** Arco puxado, ou o braço descansando depois do golpe. */
  private showPull({ charge, loadout, slot, wait }: CombatState): void {
    const { charge: seconds, rpm } = WEAPONS[loadout[slot]];
    const resting = slot === MELEE && wait > 0;
    this.pull.classList.toggle('resting', resting);
    this.pull.style.opacity = charge > 0 || resting ? '1' : '0';
    if (resting) this.pullBar.style.transform = `scaleX(${1 - Math.min(1, wait / ticksPerShot(rpm))})`;
    else if (charge > 0) this.pullBar.style.transform = `scaleX(${charge / (seconds * TICK_RATE)})`;
  }

  private updateWeapon(combat: CombatState): void {
    const weapon = currentWeapon(combat);
    const melee = weapon.slot === MELEE;
    text(this.weaponName, combat.reload > 0 ? 'recarregando' : weapon.name);
    this.ammo.hidden = melee;
    const before = this.loaded.textContent;
    text(this.loaded, String(combat.ammo[combat.slot]));
    if (this.loaded.textContent !== before) this.loaded.animate({ transform: ['translateY(-5px)', 'none'] }, { duration: 80, easing: 'steps(2)' });
    text(this.reserve, String(combat.reserve[combat.slot]));
    this.ammo.classList.toggle('low', combat.ammo[combat.slot] <= weapon.mag * LOW_AMMO);

    const left = combat.loadout.map((_, slot) => (slot >= FIRST_CONSUMABLE ? combat.ammo[slot] + combat.reserve[slot] : -1));
    const loadout = `${combat.loadout.join()}:${combat.slot}:${left.join()}`;
    if (loadout === this.shownLoadout) return;
    this.shownLoadout = loadout;
    this.weaponName.animate({ transform: ['translateX(24px)', 'none'], opacity: [0, 1] }, { duration: 160, easing: 'steps(4)' });
    this.slots.forEach((slot, i) => {
      slot.classList.toggle('on', i === combat.slot);
      slot.classList.toggle('spent', left[i] === 0);
      slot.replaceChildren(Object.assign(new Image(), { src: this.icons[combat.loadout[i]], alt: '' }));
      if (left[i] >= 0) slot.append(Object.assign(document.createElement('b'), { textContent: String(left[i]) }));
    });
  }

  private updateStamina({ stamina, winded }: PlayerState): void {
    if (stamina === this.shownStamina) return;
    this.shownStamina = stamina;
    this.breath.style.transform = `scaleX(${stamina})`;
    this.stamina.ariaValueNow = String(Math.round(stamina * 100));
    this.stamina.classList.toggle('on', stamina < 1);
    this.stamina.classList.toggle('winded', winded);
  }
}
