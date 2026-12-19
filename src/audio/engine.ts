import type { LoopName } from './sounds';

const IDLE = 0.55;
const GEARS = 4;
/** Quanto o tom cai a cada troca de marcha. */
const SHIFT = 0.16;

interface Motor {
  sound: LoopName;
  gain: number;
  /** Velocidade, em metros por segundo, em que o motor está no talo. */
  top: number;
  climb: number;
}

export const MOTORS = {
  car: { sound: 'motor_car', gain: 0.5, top: 13, climb: 0.75 },
  kart: { sound: 'motor_kart', gain: 0.4, top: 35, climb: 1.15 },
} as const satisfies Record<string, Motor>;

/** Tom do motor: sobe com a velocidade e dá uma caidinha a cada marcha. */
export function enginePitch(speed: number, { top, climb }: Motor): number {
  const share = Math.min(1.2, Math.abs(speed) / top);
  const gear = Math.min(GEARS - 1, Math.floor(share * GEARS));
  const within = share * GEARS - gear;
  return IDLE + climb * share + SHIFT * (within - 0.5) * Math.min(1, share * GEARS);
}
