import type { KillEvent } from '../combat/events';
import type { Member } from '../net/protocol';
import { PICTURE_TITLES, PICTURES } from '../render/pictureNames';
import { COMBAT } from '../sim/config';
import { weaponIndex } from '../sim/weapons';
import { find } from './dom';
import { Silly } from './silly';

const FEED_TIME = 5500;
const FEED_SIZE = 5;
/** Tempo entre uma morte e outra pra contar como sequência. */
const STREAK_WINDOW = 6000;
const STREAK_SHOWN = 2200;
/** A cada tantas mortes seguidas a ovelha aparece. */
const SHEEP_EVERY = 5;
const STREAK_TITLES = ['', '', 'dupla!', 'tripla!', 'quadra!', 'chacina!', 'tá possuído!'];

const SKY_WEAPON = weaponIndex('ceu');
const BOMB_WEAPON = weaponIndex('bombona');

const pictureLabel = (name: string) => Object.assign(document.createElement('span'), { textContent: name, className: 'picture-name' });

/** Avisos da briga: acerto, dano, quem matou quem e a tela de morte. */
export class CombatFeedback {
  private readonly marker = find<SVGElement>('#hitmarker');
  private readonly hurtFrame = find<HTMLElement>('#hurt');
  private readonly arrow = find<HTMLElement>('#hurt i');
  private readonly feed = find<HTMLElement>('#feed');
  private readonly death = find<HTMLElement>('#death');
  private readonly deathTitle = find<HTMLElement>('#death strong');
  private readonly deathText = find<HTMLElement>('#death p > span');
  private readonly deathIcon = find<HTMLImageElement>('#death img');
  private readonly streakTitle = find<HTMLElement>('#streak');
  private readonly silly = new Silly();
  private streak = 0;
  /** Mortes desde a última vez que o jogador daqui morreu. */
  private life = 0;
  private lastKillAt = -Infinity;
  private streakTimer: ReturnType<typeof setTimeout> | undefined;
  private diedAt = 0;

  constructor(private readonly icons: readonly string[]) {}

  hit(kind: 'body' | 'head' | 'kill'): void {
    this.marker.classList.toggle('head', kind === 'head');
    this.marker.classList.toggle('kill', kind === 'kill');
    this.marker.getAnimations().forEach((animation) => animation.cancel());
    this.marker.animate({ opacity: [1, 1, 0], scale: kind === 'body' ? ['1', '1', '1'] : ['1.35', '1.1', '1.1'] }, { duration: kind === 'kill' ? 420 : 220 });
  }

  /** angle: de onde veio, em relação à mira. Positivo é pra direita. */
  hurt(damage: number, angle: number | null): void {
    this.arrow.hidden = angle === null;
    if (angle !== null) this.arrow.style.rotate = `${angle}rad`;
    this.hurtFrame.getAnimations().forEach((animation) => animation.cancel());
    find('#health').animate({ transform: ['translate(4px, -3px)', 'translate(-4px, 2px)', 'none'] }, { duration: 180, easing: 'steps(3)' });
    this.hurtFrame.animate({ opacity: [Math.min(1, 0.45 + damage / 90), 0] }, { duration: 700, easing: 'ease-in' });
  }

  /** Conta mais uma morte do jogador daqui e devolve quantas foram sem morrer. */
  countKill(head: boolean): number {
    this.life++;
    this.silly.killWord(head);
    if (this.life % SHEEP_EVERY === 0) this.silly.sheep();
    const now = performance.now();
    this.streak = now - this.lastKillAt < STREAK_WINDOW ? this.streak + 1 : 1;
    this.lastKillAt = now;
    const title = STREAK_TITLES[Math.min(this.streak, STREAK_TITLES.length - 1)];
    if (title) {
      this.streakTitle.textContent = title;
      this.silly.dance(this.streakTitle);
      clearTimeout(this.streakTimer);
      this.streakTimer = setTimeout(() => (this.streakTitle.textContent = ''), STREAK_SHOWN);
    }
    return this.life;
  }

  kill({ killer, victim, weapon, head, picture }: KillEvent, members: readonly Member[], selfId: number): void {
    const label = (id: number) => {
      const member = members.find((m) => m.id === id);
      return Object.assign(document.createElement('span'), { textContent: member?.name ?? 'alguém', className: `${member?.team ?? 'blue'}-name` });
    };
    const row = document.createElement('li');
    row.classList.toggle('mine', killer === selfId || victim === selfId);
    const hunter = picture === undefined ? null : PICTURE_TITLES[PICTURES[picture]];
    if (hunter) row.append(pictureLabel(hunter));
    else if (killer !== victim) row.append(label(killer));
    row.append(Object.assign(new Image(), { src: this.icons[weapon], alt: 'matou' }));
    if (head) row.append(Object.assign(document.createElement('b'), { textContent: 'na cabeça' }));
    row.append(label(victim));
    this.feed.append(row);
    if (this.feed.childElementCount > FEED_SIZE) this.feed.firstElementChild!.remove();
    setTimeout(() => row.remove(), FEED_TIME);

    if (victim !== selfId) return;
    this.streak = this.life = 0;
    this.diedAt = performance.now();
    this.deathTitle.textContent = 'morreu';
    const name = members.find((m) => m.id === killer)?.name;
    this.deathText.textContent = weapon === BOMB_WEAPON ? 'ficou perto demais da bombona' : weapon === SKY_WEAPON ? 'não se atira em quem ilumina os outros' : killer === selfId ? 'parabéns, foi você mesmo' : name ? `${name} te pegou${head ? ' na cabeça' : ''}` : 'foi um acidente';
    if (hunter) this.deathText.replaceChildren(pictureLabel(hunter), ' te pegou');
    this.deathIcon.src = this.icons[weapon];
  }

  /** waiting: só volta no próximo round. */
  update(dead: boolean, waiting: boolean, watching: boolean): void {
    const shown = dead && !watching;
    if (this.death.hidden !== !shown) this.death.hidden = !shown;
    if (!shown) return;
    const left = Math.max(1, Math.ceil(COMBAT.respawnTime - (performance.now() - this.diedAt) / 1000));
    const title = waiting ? 'espera o round acabar' : `volta em ${left}`;
    if (this.deathTitle.textContent !== title) this.deathTitle.textContent = title;
  }

  clear(): void {
    this.feed.replaceChildren();
    this.death.hidden = true;
    this.streak = this.life = 0;
    this.silly.clear();
  }
}
