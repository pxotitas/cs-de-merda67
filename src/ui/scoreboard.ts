import type { Member } from '../net/protocol';
import { find } from './dom';

const COLUMNS = ['', 'mortes feitas', 'mortes', 'ping'];
const SHORT = ['', 'K', 'D', 'ping'];
const TEAMS = { blue: 'azul', red: 'vermelho' } as const;

/** Placar enquanto o tab está apertado. */
export class Scoreboard {
  private readonly root = find<HTMLElement>('#scoreboard');
  private shown = '';

  update(visible: boolean, members: readonly Member[], selfId: number): void {
    if (this.root.hidden === visible) this.root.hidden = !visible;
    if (!visible) return;
    const key = JSON.stringify(members);
    if (key === this.shown) return;
    this.shown = key;
    this.root.replaceChildren(...(['blue', 'red'] as const).map((team) => this.table(team, members, selfId)));
  }

  private table(team: 'blue' | 'red', members: readonly Member[], selfId: number): HTMLTableElement {
    const list = members.filter((m) => m.team === team).sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
    const table = document.createElement('table');
    const caption = table.createCaption();
    caption.className = `${team}-name`;
    caption.textContent = `${TEAMS[team]} ${list.reduce((sum, m) => sum + m.kills, 0)}`;
    const head = table.createTHead().insertRow();
    COLUMNS.forEach((title, i) => {
      head.append(Object.assign(document.createElement('th'), { textContent: SHORT[i], scope: 'col', title }));
    });
    const body = table.createTBody();
    for (const { id, name, kills, deaths, ping } of list) {
      const row = body.insertRow();
      row.classList.toggle('self', id === selfId);
      for (const value of [name, kills, deaths, ping || '-']) row.insertCell().textContent = String(value);
    }
    return table;
  }
}
