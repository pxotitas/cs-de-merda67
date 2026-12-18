/** Não depende do menu, porque a falha pode vir antes de ele existir. */
export function showFailure(message: string): void {
  const play = document.querySelector<HTMLButtonElement>('#play')!;
  play.disabled = true;
  play.textContent = 'não abriu';
  document.querySelector<HTMLElement>('#status')!.textContent = message;
}
