/** A posição na lista é a camada da textura. */
export const PEOPLE = [
  'vovô',
  'capuz',
  'gamer',
  'dublê de batida',
  'lilás',
  'da praia',
  'robô bravo',
  'robô fofo',
  'doutor',
  'guarda',
  'caubói',
  'zumbi',
  'trilheiro',
  'vampira',
  'orc',
  'pirata',
  'executivo',
  'ninja',
] as const;
/** Fantasias bobas. O desenho de cada uma está em src/render/trolls.ts. */
export const TROLLS = ['ovelha emo', 'cabeção', 'cabecinha', 'bombado', 'palito', 'caixa de papelão', 'pão de forma', 'cone', 'geladeira', 'televisão'] as const;
/** A posição na lista é o número que viaja pela rede. Personagem novo entra no fim. */
export const CHARACTERS: readonly string[] = [...PEOPLE, ...TROLLS];

export function cleanCharacter(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < CHARACTERS.length ? value : 0;
}
