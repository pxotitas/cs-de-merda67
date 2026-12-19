/** O que sai da caixa, na ordem que viaja pela rede (mais um; zero é mão vazia). */
export const ITEMS = [
  { id: 'pimenta', name: 'pimenta', about: 'turbo na hora' },
  { id: 'esterco', name: 'esterco', about: 'deixa uma surpresa pra quem vem atrás' },
  { id: 'fardo', name: 'fardo de feno', about: 'rola reto e quica no muro. segurando ré, vai pra trás' },
  { id: 'galinha', name: 'galinha teleguiada', about: 'corre atrás de quem tá na sua frente' },
  { id: 'bombona', name: 'bombona', about: 'joga pra frente e explode' },
  { id: 'guarana', name: 'guaraná turbinado', about: 'invencível por uns segundos. bata em todo mundo' },
  { id: 'trovao', name: 'trovão', about: 'todo mundo na sua frente roda' },
] as const;
export type ItemId = (typeof ITEMS)[number]['id'];
export const itemIndex = (id: ItemId) => ITEMS.findIndex((item) => item.id === id);

/** late vai de 0 (primeiro) a 1 (último): quem tá atrás recebe coisa melhor. */
const WEIGHTS: Record<ItemId, (late: number) => number> = {
  pimenta: (late) => 0.35 + 0.55 * late,
  esterco: (late) => 0.95 - 0.9 * late,
  fardo: (late) => 0.8 - 0.4 * late,
  galinha: (late) => (late === 0 ? 0 : 0.75),
  bombona: (late) => 0.25 + 0.2 * late,
  guarana: (late) => 0.6 * late * late,
  trovao: (late) => 0.4 * late ** 3,
};

export function drawItem(late: number, random: number): number {
  const weights = ITEMS.map(({ id }) => WEIGHTS[id](late));
  let left = random * weights.reduce((sum, weight) => sum + weight, 0);
  const found = weights.findIndex((weight) => (left -= weight) < 0);
  return found < 0 ? 0 : found;
}
