/** Duração do dia e da noite, em segundos de verdade. */
const HALF = 300;
const FADE = 20;

/** 0 é dia, 1 é noite. Sai do relógio do computador, então todo mundo da sala vê quase a mesma hora. */
export function nightAt(milliseconds: number): number {
  const time = (milliseconds / 1000) % (HALF * 2);
  const ramp = (from: number) => Math.min(1, Math.max(0, (time - from) / FADE));
  return ramp(HALF - FADE) - ramp(HALF * 2 - FADE);
}

/** Figuras do céu, na ordem que viaja pela rede. size é metade do lado, em radianos. */
export const SKY_BODIES = [
  { name: 'sol', size: 0.26 },
  { name: 'lua', size: 0.2 },
] as const;

/** Onde ficam quando estão no alto, e quanto afundam pra sumir. */
export const ORBIT = { x: 0.6252, y: 0.6492, z: 0.4328 };
const SINK = 1.5;

/** Direção de uma figura do céu, com tamanho 1. Abaixo do horizonte o y é negativo. */
export function skyBodyAt(body: number, night: number): { x: number; y: number; z: number } {
  const y = ORBIT.y - (body === 0 ? night : 1 - night) * SINK;
  const length = Math.hypot(ORBIT.x, y, ORBIT.z);
  return { x: ORBIT.x / length, y: y / length, z: ORBIT.z / length };
}
