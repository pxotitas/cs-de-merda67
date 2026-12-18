import { loadText, saveText } from '../browser/storage';
import { CHARACTERS, cleanCharacter, PEOPLE } from '../sim/characters';
import { find } from './dom';

const KEY = 'character';

/** Escolha do personagem. */
export class Wardrobe {
  character: number;
  onChange: (character: number) => void = () => {};
  private readonly inputs: HTMLInputElement[];

  constructor(portraits: readonly string[]) {
    this.character = cleanCharacter(Number(loadText(KEY) ?? 0));
    const [people, extras] = [find<HTMLElement>('#characters'), find<HTMLElement>('#extras')];
    this.inputs = CHARACTERS.map((name, index) => {
      const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'character', checked: index === this.character });
      const option = document.createElement('label');
      option.append(input, Object.assign(new Image(), { src: portraits[index], alt: '' }), Object.assign(document.createElement('span'), { textContent: name }));
      input.addEventListener('change', () => {
        this.character = index;
        saveText(KEY, String(index));
        this.onChange(index);
      });
      (index < PEOPLE.length ? people : extras).append(option);
      return input;
    });
  }

  /** Recarrega o que está salvo, depois que a conta trouxe outra escolha. */
  refresh(): void {
    this.character = cleanCharacter(Number(loadText(KEY) ?? 0));
    this.inputs[this.character].checked = true;
    this.onChange(this.character);
  }
}
