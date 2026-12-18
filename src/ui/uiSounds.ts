import type { GameAudio } from '../audio/audio';

const CONTROLS = 'button, label:has(input), select';

/** Sons do menu inteiro num lugar só, pra botão novo já nascer com som. */
export function bindUiSounds(root: HTMLElement, audio: GameAudio): void {
  let hovered: Element | null = null;
  const controlOf = (target: EventTarget | null) => (target instanceof Element ? target.closest(CONTROLS) : null);

  root.addEventListener('pointerover', (e) => {
    const control = controlOf(e.target);
    if (control === hovered) return;
    hovered = control;
    if (control && !control.matches(':disabled, :has(:disabled)')) audio.play('ui_hover', { gain: 0.25 });
  });
  root.addEventListener('click', (e) => {
    const button = e.target instanceof Element ? e.target.closest('button') : null;
    if (!button) return;
    if (button.matches('[data-page]')) audio.play('ui_tab', { gain: 0.5 });
    else if (button.matches('.quiet')) audio.play('ui_back', { gain: 0.5 });
    else audio.play('ui_click', { gain: 0.5 });
  });
  root.addEventListener('change', (e) => {
    if (e.target instanceof HTMLInputElement && e.target.type === 'checkbox') audio.play('ui_toggle', { gain: 0.5 });
    else audio.play('ui_click', { gain: 0.4 });
  });
  // O navegador só libera som depois do primeiro clique ou tecla.
  for (const event of ['pointerdown', 'keydown']) addEventListener(event, () => audio.wake(), { once: true });
}
