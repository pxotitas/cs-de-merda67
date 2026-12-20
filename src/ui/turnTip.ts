import { find } from './dom';

/** Aviso de virar o aparelho, no menu. Na partida quem avisa é a tela cheia de #touch-turn. */
export function bindTurnTip(): void {
  const tip = find<HTMLElement>('#turn-tip');
  find('#turn-tip button').addEventListener('click', () => (tip.hidden = true));
  // Fechou, virou e desvirou: vale avisar de novo.
  matchMedia('(orientation: landscape)').addEventListener('change', ({ matches }) => {
    if (matches) tip.hidden = false;
  });
}
