import type { GameAudio } from './audio/audio';
import type { Controls } from './input/controls';
import type { Stage } from './render/stage';
import type { Session } from './session/session';
import { isVacant } from './sim/combat';
import { WEAPONS, type Loadout } from './sim/weapons';
import type { Team } from './map/types';
import { useKeyName } from './ui/objectiveHud';
import { PurseHud } from './ui/purse';
import { Shop } from './ui/shop';
import { find } from './ui/dom';

const REACH = 1.2;

/** Liga a loja, o dinheiro e as armas do chão à partida. */
export class ShopPresenter {
  private readonly shop: Shop;
  private readonly purse = new PurseHud();
  private readonly pickHint = find<HTMLElement>('#pick-hint');
  private carried = '';
  openKey = 'B';

  constructor(
    private readonly stage: Stage,
    private readonly audio: GameAudio,
    private readonly controls: Controls,
    icons: readonly string[],
    private readonly session: () => Session,
    wanted: () => Loadout,
    /** Trava o mouse de novo. Devolve false se o navegador recusou. */
    private readonly relock: () => Promise<boolean>,
  ) {
    this.shop = new Shop(icons, wanted);
    this.shop.onTrade = (deal, item) => this.session().trade(deal, item);
    this.shop.onClose = () => void this.close();
    find('#purse').addEventListener('click', () => this.toggle());
  }

  /** Devolve false se aqui não é lugar de loja: aí a tecla abre o arsenal de sempre. */
  toggle(): boolean {
    const { shop } = this.session();
    if (!shop) return false;
    if (this.shop.open) void this.close();
    else if (shop[0][4] > 0) {
      this.shop.toggle(true);
      this.controls.browse(true);
    } else this.audio.play('empty', { gain: 0.6 });
    return true;
  }

  private async close(): Promise<void> {
    if (!this.shop.open) return;
    this.shop.toggle(false);
    await this.relock();
    this.controls.browse(false);
  }

  clear(): void {
    this.purse.clear();
    this.carried = '';
    if (this.shop.open) {
      this.shop.toggle(false);
      this.controls.browse(false);
    }
  }

  update(team: Team): void {
    const { shop, guns, combat, player, bomb, members } = this.session();
    const alive = combat.health > 0;
    this.stage.guns.update(guns);
    this.purse.update(shop, alive, this.shop.open, this.openKey);
    if (shop) {
      const defends = bomb !== null && (bomb[5] === 0 ? 'blue' : 'red') !== team;
      this.shop.update(shop, combat, defends, (id) => members.find((member) => member.id === id)?.name ?? '');
      if (this.shop.open && (shop[0][4] === 0 || !alive)) void this.close();
    }
    const near = alive ? guns.find(([, weapon, x, y, z]) => Math.hypot(x - player.x, z - player.z) < REACH && Math.abs(y - player.y) < 1.5 && !isVacant(combat, WEAPONS[weapon].slot) && combat.loadout[WEAPONS[weapon].slot] !== weapon) : undefined;
    this.pickHint.hidden = !near;
    if (near) {
      const text = `${useKeyName()} pra trocar por ${WEAPONS[near[1]].name}`;
      if (this.pickHint.textContent !== text) this.pickHint.textContent = text;
    }
    this.listen(shop !== null, combat.loadout.join());
  }

  /** Barulho de arma nova na mão, seja comprada ou do chão. */
  private listen(shopping: boolean, loadout: string): void {
    if (shopping && this.carried && loadout !== this.carried) this.audio.play('pickup', { gain: 0.5 });
    this.carried = shopping ? loadout : '';
  }
}
