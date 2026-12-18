/** Ovelhas e parentes. O modelo de cada uma está em src/render/flock.ts. A posição é o número que viaja pela rede: bicho novo entra no fim. */
export const CHARACTERS = ['ovelha roxa', 'ovelha soldado', 'ovelha emo', 'meio ovelha, meio robô', 'carneiro brabo', 'bode velho', 'cabrito', 'bode executivo', 'íbex ninja'] as const;

export function cleanCharacter(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < CHARACTERS.length ? value : 0;
}
