import type { Point } from '../combat/blast';
import { MOVE, TICK_RATE } from '../sim/config';
import type { Surroundings } from '../session/hostSession';
import { BOTS } from './config';
import { eyesOf, flatGap, isClear, spot, yawTo } from './senses';
import type { Skill } from './skills';
import type { Squad } from './squad';
import { turnTo } from './aim';

export interface Prey {
  id: number;
  /** Onde foi visto por último, ou onde ele acha que está. */
  at: Point;
  seenAt: number;
  /** Começo deste encontro, pra contar o tempo de reação. */
  since: number;
  part: 'head' | 'chest' | null;
  /** Viu mesmo, ou só ouviu falar? */
  sure: boolean;
}

/** Sumiu por mais que isto: o próximo encontro começa com susto de novo. */
const FRESH = 1.2 * TICK_RATE;
const LOUD_STEP = MOVE.walkSpeed * 1.15;

/** Olhos, ouvidos e memória de um bot. Ele só sabe o que viu, ouviu ou um colega contou. */
export class Memory {
  prey: Prey | null = null;
  blindUntil = 0;
  private heardAt = 0;
  private hurtAt = 0;

  constructor(private readonly squad: Squad) {}

  reset(tick: number): void {
    this.prey = null;
    this.blindUntil = 0;
    this.heardAt = this.hurtAt = tick;
  }

  sees(tick: number): boolean {
    return this.prey !== null && this.prey.part !== null && tick >= this.blindUntil;
  }

  look(tick: number, around: Surroundings, yaw: number, skill: Skill): void {
    const { body, world, team, id } = around;
    this.dazzle(tick, around, yaw);
    const enemies = around.fighters.filter((one) => one.team !== team && one.alive);
    if (this.prey && !enemies.some((one) => one.id === this.prey!.id)) this.prey = null;
    if (this.prey) this.prey.part = null;
    if (tick >= this.blindUntil) {
      const seen = enemies
        .map((one) => ({ one, gap: flatGap(body, one.body), part: spot(world, body, yaw, one.body, skill.sight, this.squad.clouds) }))
        .filter(({ part }) => part !== null)
        .sort((a, b) => a.gap - b.gap);
      const best = seen.find(({ one, gap }) => one.id === this.prey?.id && gap < seen[0].gap + 4) ?? seen[0];
      if (best) {
        const { id: target, body: at } = best.one;
        const known = this.prey?.id === target && this.prey.sure && tick - this.prey.seenAt < FRESH;
        this.prey = { id: target, at: { x: at.x, y: at.y, z: at.z }, seenAt: tick, since: known ? this.prey!.since : tick, part: best.part, sure: true };
        this.squad.report(target, at, id);
        return;
      }
    }
    if (this.prey && tick - this.prey.seenAt > BOTS.memory * TICK_RATE) this.prey = null;
    this.listen(tick, around, enemies);
  }

  /** Flash perto e na cara cega. */
  private dazzle(tick: number, { body, world }: Surroundings, yaw: number): void {
    const eyes = eyesOf(body);
    for (const flash of this.squad.flashes) {
      const gap = flatGap(eyes, flash);
      if (tick - flash.tick > BOTS.lookEvery * TICK_RATE + 1 || gap > flash.radius) continue;
      if (Math.abs(turnTo(yaw, yawTo(eyes, flash))) > 1.3 || !isClear(world, eyes, { x: flash.x, y: flash.y + 0.2, z: flash.z })) continue;
      this.blindUntil = Math.max(this.blindUntil, tick + BOTS.blindTime * TICK_RATE * (1 - (gap / flash.radius) * 0.6));
    }
  }

  private listen(tick: number, { body, id }: Surroundings, enemies: Surroundings['fighters']): void {
    const pain = this.squad.painOf(id, this.hurtAt);
    if (pain) {
      this.hurtAt = pain.tick;
      const attacker = enemies.find((one) => one.id === pain.attacker);
      if (attacker) this.guess(tick, body, attacker.id, attacker.body);
      return;
    }
    if (this.prey && tick - this.prey.seenAt < FRESH) return;
    const shot = [...this.squad.noises].reverse().find((noise) => noise.tick > this.heardAt && enemies.some((one) => one.id === noise.shooter && flatGap(body, one.body) < noise.reach));
    const maker = shot
      ? enemies.find((one) => one.id === shot.shooter)
      : enemies.find((one) => one.body.grounded && Math.hypot(one.body.vx, one.body.vz) > LOUD_STEP && flatGap(body, one.body) < BOTS.stepHearing && Math.abs(one.body.y - body.y) < 3);
    if (maker) {
      this.heardAt = tick;
      this.guess(tick, body, maker.id, maker.body);
      return;
    }
    const word = this.prey ? undefined : this.squad.word(id);
    if (word && enemies.some((one) => one.id === word.target)) this.guess(tick, body, word.target, word);
  }

  /** Palpite de onde está, pior quanto mais longe. */
  private guess(tick: number, body: Point, id: number, at: Point): void {
    const off = flatGap(body, at) * BOTS.earError;
    const wrong = () => (Math.random() * 2 - 1) * off;
    this.prey = { id, at: { x: at.x + wrong(), y: at.y, z: at.z + wrong() }, seenAt: tick, since: tick, part: null, sure: false };
  }
}
