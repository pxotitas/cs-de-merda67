import { defaultMix, GROUP_NAMES, LOUDEST, SOUND_GROUPS, type SoundGroup } from '../audio/mix';
import type { GameAudio } from '../audio/audio';
import { find } from './dom';
import type { Settings } from './settings';

const TRY_MS = 2500;

/** Um volume por grupo de som. Soltar o controle toca um exemplo. */
export function bindMix(settings: Settings, audio: GameAudio, commit: () => void): () => void {
  const rows = GROUP_NAMES.map((group) => row(group));
  find('#mix').append(...rows.map(({ element }) => element));
  const fill = () => rows.forEach(({ show }) => show());

  function row(group: SoundGroup): { element: HTMLElement; show: () => void } {
    const id = `mix-${group}`;
    const element = Object.assign(document.createElement('div'), { className: 'row slider' });
    const label = Object.assign(document.createElement('label'), { htmlFor: id });
    label.append(group, Object.assign(document.createElement('small'), { textContent: SOUND_GROUPS[group].about }));
    const output = document.createElement('output');
    output.setAttribute('for', id);
    const input = Object.assign(document.createElement('input'), { id, type: 'range', min: '0', max: String(LOUDEST), step: '0.05' });
    const show = () => {
      input.value = String(settings.mix[group]);
      output.value = settings.mix[group] === 0 ? 'mudo' : `${Math.round(settings.mix[group] * 100)}%`;
    };
    input.addEventListener('input', () => {
      settings.mix[group] = input.valueAsNumber;
      show();
      commit();
    });
    input.addEventListener('change', (e) => {
      // O menu já toca um clique em toda mudança, e taparia o exemplo.
      e.stopPropagation();
      audio.sample(SOUND_GROUPS[group].sample, TRY_MS);
    });
    element.append(label, output, input);
    return { element, show };
  }

  find('#reset-mix').addEventListener('click', () => {
    settings.mix = defaultMix();
    fill();
    commit();
  });
  return fill;
}
