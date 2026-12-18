import { loadText, saveText } from '../browser/storage';
import { cleanRules, type MatchRules } from '../session/match';
import { find } from './dom';

const KEY = 'rules';

/** Regras da partida de quem cria a sala. */
export class RulesForm {
  private readonly mode = find<HTMLSelectElement>('#rule-mode');
  private readonly rounds = find<HTMLSelectElement>('#rule-rounds');
  private readonly minutes = find<HTMLSelectElement>('#rule-minutes');
  private readonly changeMap = find<HTMLInputElement>('#rule-change-map');
  private readonly summary = find<HTMLElement>('#rules summary');

  constructor() {
    let saved: unknown = null;
    try {
      saved = JSON.parse(loadText(KEY) ?? 'null');
    } catch {
      // Salvo estragado: fica o padrão.
    }
    const rules = cleanRules(saved);
    this.mode.value = rules.mode;
    this.rounds.value = String(rules.rounds);
    this.minutes.value = String(rules.minutes);
    this.changeMap.checked = rules.changeMap;
    for (const field of [this.mode, this.rounds, this.minutes, this.changeMap]) {
      field.addEventListener('change', () => {
        saveText(KEY, JSON.stringify(this.rules));
        this.describe();
      });
    }
    this.describe();
  }

  get rules(): MatchRules {
    return cleanRules({ mode: this.mode.value, rounds: this.rounds.value, minutes: this.minutes.value, changeMap: this.changeMap.checked });
  }

  private describe(): void {
    const { mode, rounds, minutes } = this.rules;
    this.summary.textContent = `${mode}, ${rounds} ${rounds === 1 ? 'round' : 'rounds'} de ${minutes} min`;
  }
}
