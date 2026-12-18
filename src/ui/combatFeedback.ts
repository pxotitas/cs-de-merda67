import type { KillEvent } from '../combat/events';
import type { Member } from '../net/protocol';
import { COMBAT } from '../sim/config';
import { find } from './dom';

const FEED_TIME = 5500;
const FEED_SIZE = 5;

/** Avisos da briga: acerto, dano, quem matou quem e a tela de morte. */
export class CombatFeedback {
  private readonly marker = find<SVGElement>('#hitmarker');
  private readonly hurtFrame = find<HTMLElement>('#hurt');
  private readonly arrow = find<HTMLElement>('#hurt i');
  private readonly feed = find<HTMLElement>('#feed');
  private readonly death = find<HTMLElement>('#death');
  private readonly deathTitle = find<HTMLElement>('#death strong');
  private readonly deathText = find<HTMLElement>('#death span');
  private readonly deathIcon = find<HTMLImageElement>('#death img');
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
    this.hurtFrame.animate({ opacity: [Math.min(1, 0.45 + damage / 90), 0] }, { duration: 700, easing: 'ease-in' });
  }

  kill({ killer, victim, weapon, head }: KillEvent, members: readonly Member[], selfId: number): void {
    const label = (id: number) => {
      const member = members.find((m) => m.id === id);
      return Object.assign(document.createElement('span'), { textContent: member?.name ?? 'alguém', className: `${member?.team ?? 'blue'}-name` });
    };
    const row = document.createElement('li');
    row.classList.toggle('mine', killer === selfId || victim === selfId);
    row.append(label(killer), Object.assign(new Image(), { src: this.icons[weapon], alt: 'matou' }));
    if (head) row.append(Object.assign(document.createElement('b'), { textContent: 'na cabeça' }));
    row.append(label(victim));
    this.feed.append(row);
    if (this.feed.childElementCount > FEED_SIZE) this.feed.firstElementChild!.remove();
    setTimeout(() => row.remove(), FEED_TIME);

    if (victim !== selfId) return;
    this.diedAt = performance.now();
    this.deathTitle.textContent = 'morreu';
    this.deathText.textContent = `${members.find((m) => m.id === killer)?.name ?? 'alguém'} te pegou${head ? ' na cabeça' : ''}`;
    this.deathIcon.src = this.icons[weapon];
  }

  update(dead: boolean): void {
    if (this.death.hidden !== !dead) this.death.hidden = !dead;
    if (!dead) return;
    const left = Math.max(1, Math.ceil(COMBAT.respawnTime - (performance.now() - this.diedAt) / 1000));
    const title = `volta em ${left}`;
    if (this.deathTitle.textContent !== title) this.deathTitle.textContent = title;
  }

  clear(): void {
    this.feed.replaceChildren();
    this.death.hidden = true;
  }
}
