import type { Visibility } from '../account/gate';
import { loadText, saveText } from '../browser/storage';
import { FEATURED, mapsFor } from '../map';
import type { GameMap } from '../map/types';
import { cleanRules, DEFAULT_RULES, type MatchMode, type MatchRules } from '../session/match';
import { find } from './dom';
import { modeCards } from './modeCards';

const KEY = 'rules';
const ROUNDS = [1, 3, 5, 7, 10, 15];
/** No casual os times trocam de lado na metade, então a conta é par. */
const CASUAL_ROUNDS = [6, 8, 12, 16, 24];
const CASUAL = { rounds: 12, minutes: 2 };
const MINUTES = [1, 2, 3, 5, 10, 20];
const HINTS: Record<Visibility, string> = {
  private: 'só entra quem tiver o convite.',
  friends: 'aparece pros seus amigos, e só eles entram.',
  public: 'aparece pra qualquer um com conta. quem entra consegue descobrir seu IP, como em todo jogo direto entre PCs.',
};
const NAMES: Record<Visibility, string> = { private: 'privada', friends: 'só amigos', public: 'pública' };

export interface MatchChoice {
  map: GameMap;
  rules: MatchRules;
  visibility: Visibility;
}

/** Página de criar partida: modo, mapa, regras e quem entra. Dentro da sala, o host usa a mesma pra trocar. */
export class MatchForm {
  onSubmit: (choice: MatchChoice) => void = () => {};
  onBack: () => void = () => {};
  private rules: MatchRules;
  private map: GameMap;
  private visibility: Visibility = 'private';
  private hasAccount = false;
  private inRoom = false;
  private busy = false;
  private offered: readonly GameMap[] = [];
  private roundsOffered: readonly number[] = [];
  private readonly root = find<HTMLElement>('#create');
  private readonly submit = find<HTMLButtonElement>('#create-submit');
  private readonly summary = find<HTMLElement>('#create-summary');
  private readonly status = find<HTMLElement>('#create-status');
  private readonly rotation = find<HTMLFieldSetElement>('#create-rotation');

  constructor(map: GameMap) {
    this.map = map;
    let saved: unknown = null;
    try {
      saved = JSON.parse(loadText(KEY) ?? 'null');
    } catch {
      // Salvo estragado: fica o padrão.
    }
    this.rules = cleanRules(saved);
    find('#create-modes').append(...modeCards((mode) => this.pickMode(mode)));
    find('#create-minutes').append(...MINUTES.map((minutes) => this.chip('minutes', String(minutes), () => this.change({ minutes }))));
    find('#create-visibility').append(...(Object.keys(NAMES) as Visibility[]).map((visibility) => this.chip('visibility', NAMES[visibility], () => {
      this.visibility = visibility;
      this.show();
    }, visibility)));
    find('#create-change-map').addEventListener('change', (e) => this.change({ changeMap: (e.target as HTMLInputElement).checked }));
    this.submit.addEventListener('click', () => this.onSubmit({ map: this.map, rules: this.rules, visibility: this.visibility }));
    find('#create-back').addEventListener('click', () => this.onBack());
    this.show();
  }

  private pickMode(mode: MatchMode): void {
    const same = (mode === 'casual') === (this.rules.mode === 'casual');
    const { rounds, minutes } = DEFAULT_RULES;
    this.change(same ? { mode } : mode === 'casual' ? { mode, ...CASUAL } : { mode, rounds, minutes });
  }

  private offerRounds(): void {
    const options = this.rules.mode === 'casual' ? CASUAL_ROUNDS : ROUNDS;
    if (this.roundsOffered === options) return;
    this.roundsOffered = options;
    find('#create-rounds').replaceChildren(...options.map((rounds) => this.chip('rounds', String(rounds), () => this.change({ rounds }))));
  }

  /** Kart só corre em pista, então trocar de modo troca a lista de mapas. */
  private offerMaps(): void {
    const { mode } = this.rules;
    const maps = mapsFor(mode);
    if (!maps.includes(this.map)) this.map = maps[0];
    if (this.offered === maps) return;
    this.offered = maps;
    find('#create-maps').replaceChildren(...maps.map((option) => this.mapTile(option)));
    this.rotation.replaceChildren(...maps.map(({ id, name }) => {
      const label = document.createElement('label');
      const input = Object.assign(document.createElement('input'), { type: 'checkbox', value: id });
      input.addEventListener('change', () => this.change({ maps: this.chosen }));
      label.append(input, name);
      return label;
    }));
  }

  private mapTile(map: GameMap): HTMLLabelElement {
    const label = document.createElement('label');
    label.classList.toggle('featured', FEATURED.has(map.id));
    const input = Object.assign(document.createElement('input'), { type: 'radio', name: 'create-map', value: map.id });
    input.addEventListener('change', () => {
      this.map = map;
      this.show();
    });
    label.append(input, Object.assign(new Image(), { src: `/maps/${map.id}-mini.webp`, alt: '', loading: 'lazy' }), Object.assign(document.createElement('strong'), { textContent: map.name }));
    return label;
  }

  private chip(name: string, text: string, pick: () => void, value = text): HTMLLabelElement {
    const label = document.createElement('label');
    const input = Object.assign(document.createElement('input'), { type: 'radio', name: `create-${name}`, value });
    input.addEventListener('change', pick);
    label.append(input, text);
    return label;
  }

  /** Todos marcados ou nenhum dá no mesmo: entram todos, até os que forem criados depois. */
  private get chosen(): string[] {
    const boxes = [...this.rotation.querySelectorAll('input')];
    const on = boxes.filter((box) => box.checked).map((box) => box.value);
    return on.length === boxes.length ? [] : on;
  }

  private change(part: Partial<MatchRules>): void {
    this.rules = { ...this.rules, ...part };
    saveText(KEY, JSON.stringify(this.rules));
    this.show();
  }

  setMap(map: GameMap): void {
    this.map = map;
    if (!mapsFor(this.rules.mode).includes(map)) this.rules = { ...this.rules, mode: map.track ? 'kart' : 'mata-mata' };
    this.show();
  }

  setAccount(name: string | null): void {
    this.hasAccount = name !== null;
    this.show();
  }

  setRoom(inRoom: boolean): void {
    this.inRoom = inRoom;
    this.show();
  }

  setBusy(busy: boolean): void {
    this.busy = busy;
    this.show();
  }

  say(text: string): void {
    this.status.textContent = text;
  }

  private show(): void {
    this.offerMaps();
    this.offerRounds();
    const { mode, rounds, minutes, changeMap, maps } = this.rules;
    const racing = mode === 'kart';
    const check = (name: string, value: string) => {
      for (const input of this.root.querySelectorAll<HTMLInputElement>(`input[name="${name}"]`)) input.checked = input.value === value;
    };
    check('mode', mode);
    check('create-map', this.map.id);
    check('create-rounds', String(rounds));
    check('create-minutes', String(minutes));
    check('create-visibility', this.visibility);
    find<HTMLInputElement>('#create-change-map').checked = changeMap;
    this.rotation.hidden = !changeMap || racing;
    find('#create-rounds-title').textContent = racing ? 'voltas' : 'rounds';
    find<HTMLElement>('#create-minutes').parentElement!.hidden = racing;
    for (const box of this.rotation.querySelectorAll('input')) box.checked = maps.length === 0 || maps.includes(box.value);
    const locked = !this.inRoom && this.visibility !== 'private' && !this.hasAccount;
    find('#create-hint').textContent = locked ? 'pra esse tipo de sala, entre na sua conta primeiro.' : HINTS[this.visibility];
    find<HTMLElement>('#create-who').hidden = this.inRoom;
    this.submit.disabled = locked || this.busy;
    this.submit.textContent = this.inRoom ? 'trocar e recomeçar' : 'criar partida';
    this.summary.textContent = `${mode} em ${this.map.name}, ${racing ? `${rounds} ${rounds === 1 ? 'volta' : 'voltas'}` : `${rounds} ${rounds === 1 ? 'round' : 'rounds'} de ${minutes} min`}${this.inRoom ? '' : `, sala ${NAMES[this.visibility]}`}`;
  }
}
