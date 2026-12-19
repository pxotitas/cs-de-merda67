/** A corrida como viaja pela rede e como a tela lê. */
export const RACE_PHASE = { grid: 0, racing: 1, over: 2 } as const;

/** quem, volta atual, colocação, item mais um, sorteando o item, tempo de chegada em décimos (0 correndo), metros andados. */
export type RacerView = [id: number, lap: number, place: number, item: number, rolling: number, finished: number, gone: number];
/** id, tipo (posição em ITEMS), x, y, z. */
export type ThingView = [id: number, kind: number, x: number, y: number, z: number];
/** Repete por uns instantes, e quem recebe ignora o número que já viu. */
export type HitView = [serial: number, attacker: number, victim: number, kind: number];

/** clock: décimos que faltam pra largada, de corrida, ou pra próxima. taken: um bit por caixa pega. */
export type RaceView = [phase: number, clock: number, laps: number, taken: number, racers: RacerView[], things: ThingView[], hits: HitView[]];

const LENGTHS = { racers: 7, things: 5, hits: 4 };
const MOST = 60;

function isTable(data: unknown, width: number): boolean {
  return Array.isArray(data) && data.length <= MOST && data.every((row) => Array.isArray(row) && row.length === width && row.every(Number.isFinite));
}

export function isRaceView(data: unknown): data is RaceView {
  return (
    Array.isArray(data) && data.length === 7 && data.slice(0, 4).every(Number.isFinite) &&
    isTable(data[4], LENGTHS.racers) && isTable(data[5], LENGTHS.things) && isTable(data[6], LENGTHS.hits)
  );
}
