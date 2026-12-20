/** Ovelhas e parentes. O modelo de cada uma está em src/render/characterLooks.ts. A posição é o número que viaja pela rede: bicho novo entra no fim. */
export const CHARACTERS = [
  'ovelha roxa', 'ovelha soldado', 'ovelha emo', 'meio ovelha, meio robô', 'carneiro brabo', 'bode velho', 'cabrito', 'bode executivo', 'íbex ninja',
  'bééphomet', 'cabrito jogador', 'ovelha de natal', 'cordeiro crente', 'ovelha da hélice', 'méénor', 'ovelha cozinheira', 'bode pirata',
  'ovelha astronauta', 'carneiro viking', 'bode cangaceiro', 'ovelha dj', 'ovelha de pijama', 'bode mago', 'ovelha dourada',
  'leopoldo', 'ovelha abelha', 'bode vampiro', 'cabrito dinossauro', 'ovelha unicórnio', 'bode esqueleto', 'ovelha palhaça', 'bode samurai', 'ovelha girassol',
  'cabrito mergulhador', 'carneiro vulcão', 'ovelha fantasma',
  'bode faraó', 'ovelha múmia', 'cabrito anúbis',
  'cabrito surfista', 'cabrito gordo', '_sheep', 'bode motoboy', 'ovelha nuvem', 'cabrito caipira', 'ovelha de banho', 'carneiro gladiador', 'bode rockstar',
] as const;

export function cleanCharacter(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < CHARACTERS.length ? value : 0;
}
