import { loadText, saveText } from '../browser/storage';
import { CHARACTERS, cleanCharacter } from '../sim/characters';
import { find } from './dom';
import { Microwave, type Spin } from './microwave';

/** Salva o nome, porque a posição na lista já mudou uma vez. */
const KEY = 'animal';
const savedCharacter = () => cleanCharacter((CHARACTERS as readonly (string | null)[]).indexOf(loadText(KEY)));

/** Escolha do personagem. */
export class Wardrobe {
  character = savedCharacter();
  onChange: (character: number) => void = () => {};
  private readonly inputs: HTMLInputElement[];

  constructor(portraits: readonly string[], spin: Spin) {
    const microwave = new Microwave(spin);
    this.inputs = CHARACTERS.map((name, index) => {
      const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'character', checked: index === this.character });
      const option = document.createElement('label');
      option.append(input, Object.assign(new Image(), { src: portraits[index], alt: '' }), Object.assign(document.createElement('span'), { textContent: name }));
      input.addEventListener('change', () => {
        this.character = index;
        saveText(KEY, name);
        this.onChange(index);
      });
      microwave.watch(option, index);
      find('#flock').append(option);
      return input;
    });
  }

  /** Recarrega o que está salvo, depois que a conta trouxe outra escolha. */
  refresh(): void {
    this.character = savedCharacter();
    this.inputs[this.character].checked = true;
    this.onChange(this.character);
  }
}
