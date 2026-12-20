import type { Member } from '../net/protocol';
import type { Team } from '../map/types';
import { find } from './dom';
import { price } from './shop';

const COLUMNS: readonly string[] = ['jogador', 'mata', 'morre', 'saldo', 'ping'];
const TEAMS: Record<Team, string> = { blue: 'azul', red: 'vermelho' };
const REFRESH_MS = 250;

export interface MatchInfo {
  map: string;
  mode: string;
  /** Código da sala, ou null jogando sozinho. */
  room: string | null;
  seconds: number;
  dead: ReadonlySet<number>;
  /** Dinheiro de quem é do time, no casual. */
  money: ReadonlyMap<number, number>;
}

function pingClass(ping: number): string {
  if (ping <= 80) return 'ping-good';
  return ping <= 160 ? 'ping-ok' : 'ping-bad';
}

/** Placar enquanto o tab está apertado: quem está vivo, quantos matou e o ping de cada um. */
export class Scoreboard {
  private readonly root = find<HTMLElement>('#scoreboard');
  private drawnAt = 0;

  constructor(private readonly portraits: readonly string[]) {}

  update(visible: boolean, members: readonly Member[], selfId: number, info: MatchInfo): void {
    if (this.root.hidden === visible) {
      this.root.hidden = !visible;
      this.drawnAt = 0;
    }
    if (!visible || performance.now() - this.drawnAt < REFRESH_MS) return;
    this.drawnAt = performance.now();
    this.root.replaceChildren(
      this.header(info, members.length),
      ...(['blue', 'red'] as const).map((team) => this.table(team, members, selfId, info)),
    );
  }

  private header({ map, mode, room, seconds }: MatchInfo, players: number): HTMLElement {
    const header = document.createElement('header');
    const clock = `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
    const where = room ? `sala ${room}` : 'sozinho';
    header.append(
      Object.assign(document.createElement('h2'), { textContent: map }),
      Object.assign(document.createElement('p'), { textContent: `${mode}, ${where}, ${players} em jogo, ${clock}` }),
    );
    return header;
  }

  private table(team: Team, members: readonly Member[], selfId: number, { dead, money }: MatchInfo): HTMLTableElement {
    const list = members.filter((m) => m.team === team).sort((a, b) => b.kills - a.kills || a.deaths - b.deaths);
    const table = document.createElement('table');
    const caption = table.createCaption();
    caption.className = `${team}-name`;
    caption.append(TEAMS[team], Object.assign(document.createElement('b'), { textContent: String(list.reduce((sum, m) => sum + m.kills, 0)) }));
    const head = table.createTHead().insertRow();
    const rich = list.some(({ id }) => money.has(id));
    for (const title of rich ? [...COLUMNS, 'dinheiro'] : COLUMNS) head.append(Object.assign(document.createElement('th'), { textContent: title, scope: 'col' }));
    const body = table.createTBody();
    for (const { id, name, character, kills, deaths, ping } of list) {
      const row = body.insertRow();
      row.classList.toggle('self', id === selfId);
      row.classList.toggle('dead', dead.has(id));
      row.insertCell().append(Object.assign(new Image(), { src: this.portraits[character], alt: '' }), name);
      for (const value of [kills, deaths, kills - deaths]) row.insertCell().textContent = String(value);
      const latency = row.insertCell();
      latency.textContent = ping > 0 ? `${ping} ms` : id === 0 ? 'host' : '-';
      if (ping > 0) latency.className = pingClass(ping);
      if (rich) row.insertCell().textContent = price(money.get(id) ?? 0);
    }
    if (list.length === 0) {
      const row = body.insertRow();
      row.className = 'empty';
      Object.assign(row.insertCell(), { colSpan: COLUMNS.length, textContent: 'ninguém ainda' });
    }
    return table;
  }
}
