import { loadText, saveText } from '../browser/storage';
import { MAPS } from '../map';
import { cleanRules, type MatchMode, type MatchRules } from '../session/match';
import { find } from './dom';

const KEY = 'rules';
const ABOUT: Record<MatchMode, string> = {
  'mata-mata': 'o time que matar mais no tempo leva o round.',
  eliminação: 'uma vida por round. o último time de pé leva.',
  casual: 'uma vida por round. um time planta a bombona no curral ou na horta, o outro desarma. na metade, troca.',
  'rouba-bandeira': 'pegue a bandeira do outro time e traga até a sua. três vezes leva o round.',
  escadinha: 'todo mundo começa igual. cada morte dá a próxima arma, e quem matar com a faca no fim leva.',
};

/** Regras da partida de quem cria a sala. */
export class RulesForm {
  private readonly mode = find<HTMLSelectElement>('#rule-mode');
  private readonly rounds = find<HTMLSelectElement>('#rule-rounds');
  private readonly minutes = find<HTMLSelectElement>('#rule-minutes');
  private readonly changeMap = find<HTMLInputElement>('#rule-change-map');
  private readonly about = find<HTMLElement>('#rule-about');
  private readonly maps = find<HTMLFieldSetElement>('#rule-maps');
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
    this.maps.append(...MAPS.map(({ id, name }) => {
      const label = Object.assign(document.createElement('label'), { className: 'check' });
      label.append(name, Object.assign(document.createElement('input'), { type: 'checkbox', value: id, checked: rules.maps.length === 0 || rules.maps.includes(id) }));
      return label;
    }));
    for (const field of [this.mode, this.rounds, this.minutes, this.changeMap, this.maps]) {
      field.addEventListener('change', () => {
        saveText(KEY, JSON.stringify(this.rules));
        this.describe();
      });
    }
    this.describe();
  }

  get rules(): MatchRules {
    return cleanRules({ mode: this.mode.value, rounds: this.rounds.value, minutes: this.minutes.value, changeMap: this.changeMap.checked, maps: this.chosen });
  }

  /** Todos marcados ou nenhum dá no mesmo: entram todos, até os que forem criados depois. */
  private get chosen(): string[] {
    const boxes = [...this.maps.querySelectorAll('input')];
    const on = boxes.filter((box) => box.checked).map((box) => box.value);
    return on.length === boxes.length ? [] : on;
  }

  private describe(): void {
    const { mode, rounds, minutes, changeMap } = this.rules;
    this.about.textContent = ABOUT[mode];
    this.maps.hidden = !changeMap;
    this.summary.textContent = `${mode}, ${rounds} ${rounds === 1 ? 'round' : 'rounds'} de ${minutes} min`;
  }
}
