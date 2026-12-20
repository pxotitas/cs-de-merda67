import type { PlayerState } from '../sim/types';

/** O que os outros precisam saber de quem dirige, num número só. */
export interface Gear {
  ride: number;
  seat: number;
  /** -1 ou 1 derrapando pra um lado, 0 reto. */
  drift: number;
  boosting: boolean;
  starred: boolean;
  spinning: boolean;
  reloading: boolean;
}

const RIDES = 32;
const DRIFT = 32;
const BOOST = 128;
const STAR = 256;
const SPIN = 512;
const SEAT = 1024;
const RELOAD = 4096;

export function packGear({ ride, seat, drift, boost, star, spin }: PlayerState, reloading = false): number {
  return ride + 1 + (Math.sign(drift) + 1) * DRIFT + (boost > 0 ? BOOST : 0) + (star > 0 ? STAR : 0) + (spin > 0 ? SPIN : 0) + seat * SEAT + (reloading ? RELOAD : 0);
}

export function unpackGear(gear: number): Gear {
  return {
    ride: (gear % RIDES) - 1,
    seat: (gear >> 10) & 3,
    drift: ((gear >> 5) & 3) - 1,
    boosting: (gear & BOOST) > 0,
    starred: (gear & STAR) > 0,
    spinning: (gear & SPIN) > 0,
    reloading: (gear & RELOAD) > 0,
  };
}
