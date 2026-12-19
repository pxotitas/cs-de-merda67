import type { Point } from '../combat/blast';
import type { PlayerState } from '../sim/types';
import type { Navigator } from './navigator';

const ARRIVED = 0.45;
const CORNER = 0.35;
/** A partir daqui a quina pede freio. */
const BRAKE_REACH = 1.6;
const SHARP = 0.6;
/** Ticks sem sair do lugar até pular, e até desistir do caminho. */
const STUCK = 35;
const LOST = 110;
/** O destino andou mais que isto: caminho novo. */
const MOVED = 1.5;
const REPLAN_TICKS = 30;
/** Quanto da velocidade de agora entra na conta, pra derrapagem não jogar ele da beirada. */
const DRIFT = 0.85;

export interface Heading {
  x: number;
  z: number;
  jump: boolean;
  /** Vem quina fechada: anda devagar. */
  slow: boolean;
}

/** Leva o corpo até um ponto, quina por quina. */
export class Pilot {
  private route: Point[] = [];
  private goal: Point | null = null;
  private plannedAt = -Infinity;
  private anchor: Point = { x: 0, y: 0, z: 0 };
  private anchorAt = 0;

  stop(): void {
    this.goal = null;
    this.route = [];
  }

  get moving(): boolean {
    return this.route.length > 0;
  }

  /** Pode chamar todo tick: só refaz o caminho se o destino mudou. Devolve false se não dá pra chegar. */
  go(goal: Point, body: PlayerState, navigator: Navigator, tick: number): boolean {
    const same = this.goal !== null && Math.hypot(goal.x - this.goal.x, goal.y - this.goal.y, goal.z - this.goal.z) < MOVED;
    if (same && (this.moving || tick - this.plannedAt < REPLAN_TICKS)) return true;
    if (!same && this.moving && tick - this.plannedAt < REPLAN_TICKS) return true;
    if (!same) this.anchorAt = tick;
    this.goal = { ...goal };
    this.plannedAt = tick;
    this.route = navigator.route(body, goal);
    return this.route.length > 0;
  }

  step(body: PlayerState, tick: number): Heading | null {
    while (this.route.length > 0 && reached(body, this.route[0], this.route.length === 1 ? ARRIVED : CORNER)) this.route.shift();
    const next = this.route[0];
    if (!next) return null;
    if (Math.hypot(body.x - this.anchor.x, body.z - this.anchor.z) > 0.5) {
      this.anchor = { x: body.x, y: body.y, z: body.z };
      this.anchorAt = tick;
    }
    const still = tick - this.anchorAt;
    if (still > LOST) {
      this.stop();
      this.anchorAt = tick;
      return null;
    }
    const dx = next.x - body.x;
    const dz = next.z - body.z;
    const distance = Math.hypot(dx, dz) || 1;
    const x = dx / distance;
    const z = dz / distance;
    const speed = Math.hypot(body.vx, body.vz);
    // Só corrige o que está indo pro lado: pra frente a velocidade é bem-vinda.
    const along = body.vx * x + body.vz * z;
    const pull = speed > 0.5 ? DRIFT : 0;
    const after = this.route[1];
    const turn = after ? Math.abs(angleBetween(x, z, after.x - next.x, after.z - next.z)) : 0;
    return {
      x: x * 2 - (body.vx - x * along) * pull,
      z: z * 2 - (body.vz - z * along) * pull,
      jump: still > STUCK && still % STUCK < 4 && body.grounded,
      slow: turn > SHARP && distance < BRAKE_REACH,
    };
  }
}

function reached(body: PlayerState, { x, y, z }: Point, reach: number): boolean {
  return Math.hypot(x - body.x, z - body.z) < reach && Math.abs(y - body.y) < 1.2;
}

function angleBetween(ax: number, az: number, bx: number, bz: number): number {
  return Math.atan2(ax * bz - az * bx, ax * bx + az * bz);
}
