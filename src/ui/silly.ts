import { find } from './dom';

const MOVES = ['spin', 'boing', 'flip', 'wobble', 'zoom', 'drunk'] as const;
const BODY_WORDS = ['foi de base', 'dormiu', 'virou saudade', 'tomou no coco', 'fechou a conta', 'deslogou', 'vai com deus', 'caiu o sinal'];
const HEAD_WORDS = ['na testa!', 'tchau, cabeça', 'penteou o cabelo', 'sem chapéu'];
const WORD_TIME = 1300;
const PARADE_TIME = 2600;

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

/** Enfeites bobos que não mudam nada no jogo. */
export class Silly {
  private readonly root = find<HTMLElement>('#silly');

  /** Cada título entra de um jeito diferente: girando, quicando, de cabeça pra baixo. */
  dance(element: HTMLElement): void {
    element.classList.remove(...MOVES);
    void element.offsetWidth;
    element.classList.add(pick(MOVES));
  }

  killWord(head: boolean): void {
    const word = Object.assign(document.createElement('b'), { textContent: pick(head ? HEAD_WORDS : BODY_WORDS) });
    const side = Math.random() < 0.5 ? -1 : 1;
    word.style.setProperty('--x', `${side * (90 + Math.random() * 130)}px`);
    word.style.setProperty('--turn', `${side * (Math.random() * 30 - 8)}deg`);
    this.show(word, WORD_TIME);
  }

  /** A ovelha atravessa a tela rolando. */
  sheep(): void {
    this.show(Object.assign(new Image(), { src: '/ui/ovelha.webp', alt: '', className: 'sheep' }), PARADE_TIME);
  }

  clear(): void {
    this.root.replaceChildren();
  }

  private show(element: HTMLElement, time: number): void {
    this.root.append(element);
    setTimeout(() => element.remove(), time);
  }
}
