/** A posição na lista é o número que viaja pela rede e a camada da textura. */
export const CHARACTERS = [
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

export function cleanCharacter(value: unknown): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < CHARACTERS.length ? value : 0;
}
