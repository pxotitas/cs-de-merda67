/** Duração do dia e da noite, em segundos de verdade. */
const HALF = 300;
const FADE = 20;

/** 0 é dia, 1 é noite. Sai do relógio do computador, então todo mundo da sala vê quase a mesma hora. */
export function nightAt(milliseconds: number): number {
  const time = (milliseconds / 1000) % (HALF * 2);
  const ramp = (from: number) => Math.min(1, Math.max(0, (time - from) / FADE));
  return ramp(HALF - FADE) - ramp(HALF * 2 - FADE);
}
