import type { KillEvent } from '../combat/events';
import { PHASE } from '../session/match';
import type { Session } from '../session/session';
import { DRIVER_SEAT } from '../sim/cabin';
import { inCar, isRiding } from '../sim/drive';
import { MELEE, WEAPONS } from '../sim/weapons';
import { ACHIEVEMENTS, type Achievement, type Collection, type Counter } from './list';
import { amountOf, loadProgress, saveProgress, type Progress } from './progress';

const FAR = 40;
/** Salvar a cada passo seria demais: junta e salva de tempos em tempos. */
const SAVE_EVERY_MS = 10_000;
/** Andou mais que isto num quadro: renasceu ou foi jogado, e não conta. */
const LEAP = 3;
const NEXTBOT = 'nextbot';

/** Vê o que a pessoa daqui faz na partida e avisa quando uma conquista sai. */
export class Tracker {
  private progress: Progress = loadProgress();
  private last: { x: number; z: number } | null = null;
  private streak = 0;
  private dirty = false;
  private savedAt = performance.now();
  private over = false;
  private finished = false;

  constructor(private readonly onUnlock: (achievement: Achievement) => void) {}

  /** A conta trouxe progresso de outro lugar. */
  reload(): void {
    this.progress = loadProgress();
    this.dirty = false;
  }

  private add(name: Counter, amount = 1): void {
    this.change(name, () => (this.progress.counts[name] += amount));
  }

  private see(name: Collection, item: string): void {
    if (this.progress.seen[name].includes(item)) return;
    this.change(name, () => this.progress.seen[name].push(item));
  }

  private change(of: Counter | Collection, act: () => void): void {
    const watched = ACHIEVEMENTS.filter((one) => one.of === of && amountOf(this.progress, one) < one.goal);
    act();
    this.dirty = true;
    for (const one of watched) {
      if (amountOf(this.progress, one) < one.goal) continue;
      this.save();
      this.onUnlock(one);
    }
  }

  kill({ killer, victim, weapon, head }: KillEvent, { selfId, player }: Session, distance: number): void {
    const { id, slot, projectile } = WEAPONS[weapon];
    if (victim === selfId) {
      this.add('deaths');
      if (id === NEXTBOT) this.add('haunted');
      this.streak = 0;
      return;
    }
    if (killer !== selfId) return;
    this.add('kills');
    this.see('guns', id);
    if (head) this.add('heads');
    if (slot === MELEE) this.add('melee');
    if (projectile?.effect === 'blast') this.add('boom');
    if (projectile?.effect === 'plasma') this.add('plasma');
    if (id === 'atropelo') this.add('runover');
    else if (inCar(player)) this.add('window');
    if (!player.grounded && !isRiding(player)) this.add('air');
    if (distance > FAR) this.add('far');
    this.streak++;
    if (this.streak > this.progress.counts.streak) this.add('streak');
  }

  frame({ map, player, combat, match, race, selfId, members }: Session, dt: number): void {
    this.see('maps', map.id);
    const { x, z } = player;
    const moved = this.last && combat.health > 0 ? Math.hypot(x - this.last.x, z - this.last.z) : 0;
    this.last = { x, z };
    if (moved > 0 && moved < LEAP) {
      if (!isRiding(player)) this.add('foot', moved);
      else if (player.seat === DRIVER_SEAT) this.add('road', moved);
    }
    if (inCar(player) && player.seat !== DRIVER_SEAT) this.add('ride', dt);

    const over = match?.[0] === PHASE.over;
    if (over && !this.over) {
      const [, , , , , blue, red] = match!;
      const team = members.find(({ id }) => id === selfId)?.team;
      if (blue !== red && (blue > red) === (team === 'blue')) this.add('wins');
    }
    this.over = over;

    const racer = race?.[4].find(([id]) => id === selfId);
    const finished = racer !== undefined && racer[5] > 0;
    if (finished && !this.finished) {
      this.add('races');
      if (racer[2] === 1) this.add('podiums');
    }
    this.finished = finished;
    if (this.dirty && performance.now() - this.savedAt > SAVE_EVERY_MS) this.save();
  }

  save(): void {
    if (!this.dirty) return;
    this.dirty = false;
    this.savedAt = performance.now();
    saveProgress(this.progress);
  }
}
