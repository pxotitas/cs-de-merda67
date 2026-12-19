import { ITEMS } from '../kart/items';
import { RACE_PHASE, type RaceView } from '../kart/raceView';
import type { Member } from '../net/protocol';
import { find } from './dom';
import { Silly } from './silly';

const ROLL_MS = 90;
const NOTE_MS = 2600;
const GO_MS = 1100;

const text = (element: Element, value: string) => {
  if (element.textContent !== value) element.textContent = value;
};
const pad = (n: number) => String(n).padStart(2, '0');
/** Décimos viram 1:23.4. */
export const raceClock = (tenths: number): string => `${Math.floor(tenths / 600)}:${pad(Math.floor((tenths % 600) / 10))}.${tenths % 10}`;

export interface Pace {
  /** Metros por segundo. */
  speed: number;
  /** De 0 a 1: o turbo que falta, e a derrapagem que já juntou. */
  boost: number;
  drift: number;
  /** A derrapagem já vale turbo: 1 pequeno, 2 grande. */
  level: number;
  wrongWay: boolean;
}

/** Tela de corrida: colocação, volta, item, velocidade e classificação. Entra no lugar da vida, da arma e do radar. */
export class RaceHud {
  private readonly root = find<HTMLElement>('#race');
  private readonly place = find<HTMLElement>('#race-place');
  private readonly lap = find<HTMLElement>('#race-lap');
  private readonly time = find<HTMLElement>('#race-time');
  private readonly item = find<HTMLElement>('#race-item');
  private readonly itemName = find<HTMLElement>('#race-item span');
  private readonly itemImage = find<HTMLImageElement>('#race-item img');
  private readonly order = find<HTMLOListElement>('#race-order');
  private readonly speed = find<HTMLElement>('#race-speed strong');
  private readonly gauge = find<HTMLElement>('#race-speed i');
  private readonly note = find<HTMLElement>('#race-note');
  private readonly lights = find<HTMLElement>('#race-lights');
  private readonly help = find<HTMLElement>('#race-help');
  private readonly podium = find<HTMLElement>('#race-podium');
  private readonly silly = new Silly();
  private shownOrder = '';
  private shownPlace = 0;
  private shownLights = '';
  private noteTimer: ReturnType<typeof setTimeout> | undefined;
  private goTimer: ReturnType<typeof setTimeout> | undefined;

  constructor(private readonly icons: readonly string[], private readonly colorOf: (id: number) => string) {}

  hide(): void {
    this.root.hidden = true;
    this.shownPlace = 0;
    this.shownOrder = this.shownLights = '';
    document.body.classList.remove('racing');
  }

  say(message: string, bad = false): void {
    clearTimeout(this.noteTimer);
    this.note.textContent = message;
    this.note.classList.toggle('bad', bad);
    this.note.hidden = false;
    this.silly.dance(this.note);
    this.noteTimer = setTimeout(() => (this.note.hidden = true), NOTE_MS);
  }

  update([phase, clock, laps, , racers]: RaceView, members: readonly Member[], selfId: number, pace: Pace): void {
    this.root.hidden = false;
    document.body.classList.add('racing');
    const own = racers.find(([id]) => id === selfId);
    const nameOf = (id: number) => members.find((member) => member.id === id)?.name ?? 'alguém';
    if (own) {
      const [, lap, place, item, rolling, finished] = own;
      this.showPlace(place);
      text(this.lap, finished ? 'chegou!' : lap === laps && laps > 1 ? 'última volta' : `volta ${lap} de ${laps}`);
      text(this.time, raceClock(finished || (phase === RACE_PHASE.racing ? clock : 0)));
      this.showItem(item, rolling > 0);
    }
    text(this.speed, String(Math.round(pace.speed * 3.6)));
    const filling = pace.boost > 0 ? pace.boost : pace.drift;
    this.gauge.style.transform = `scaleX(${Math.min(1, filling).toFixed(2)})`;
    this.gauge.dataset.level = pace.boost > 0 ? 'boost' : String(pace.level);
    this.root.classList.toggle('wrong-way', pace.wrongWay && phase === RACE_PHASE.racing);
    this.showOrder(racers, nameOf, selfId);
    this.showLights(phase, clock);
    this.help.hidden = phase !== RACE_PHASE.grid;
    this.showPodium(phase, clock, racers, nameOf, selfId);
  }

  private showPlace(place: number): void {
    if (place === this.shownPlace) return;
    const better = place < this.shownPlace;
    this.shownPlace = place;
    this.place.replaceChildren(String(place), Object.assign(document.createElement('sup'), { textContent: 'º' }));
    this.place.dataset.place = String(place);
    this.place.animate({ transform: [better ? 'translateY(26px) scale(1.3)' : 'translateY(-26px) scale(0.8)', 'none'] }, { duration: 220, easing: 'steps(5)' });
  }

  private showItem(item: number, rolling: boolean): void {
    this.item.classList.toggle('empty', item === 0);
    this.item.classList.toggle('rolling', rolling);
    const kind = rolling ? Math.floor(performance.now() / ROLL_MS) % ITEMS.length : item - 1;
    if (kind >= 0 && this.itemImage.dataset.kind !== String(kind)) {
      this.itemImage.dataset.kind = String(kind);
      this.itemImage.src = this.icons[kind];
    }
    text(this.itemName, item === 0 || rolling ? '' : ITEMS[item - 1].name);
  }

  private showOrder(racers: RaceView[4], nameOf: (id: number) => string, selfId: number): void {
    const key = racers.map(([id, , place, , , finished]) => `${id}:${place}:${finished > 0}:${nameOf(id)}`).join();
    if (key === this.shownOrder) return;
    this.shownOrder = key;
    this.order.replaceChildren(...racers.map(([id, , place, , , finished]) => {
      const row = document.createElement('li');
      row.classList.toggle('own', id === selfId);
      row.classList.toggle('done', finished > 0);
      const color = document.createElement('i');
      color.style.background = this.colorOf(id);
      row.append(Object.assign(document.createElement('b'), { textContent: String(place) }), color, nameOf(id));
      return row;
    }));
  }

  /** 3, 2, 1 e o vai. */
  private showLights(phase: number, clock: number): void {
    const count = phase === RACE_PHASE.grid ? (clock > 30 ? 'prepara' : String(Math.max(1, Math.ceil(clock / 10)))) : 'foi';
    if (count === this.shownLights) return;
    const starting = this.shownLights === '1';
    this.shownLights = count;
    clearTimeout(this.goTimer);
    this.lights.hidden = count === 'foi' && !starting;
    text(this.lights, count === 'foi' ? 'pisa!' : count);
    this.lights.classList.toggle('go', count === 'foi');
    this.silly.dance(this.lights);
    if (count === 'foi') this.goTimer = setTimeout(() => (this.lights.hidden = true), GO_MS);
  }

  private showPodium(phase: number, clock: number, racers: RaceView[4], nameOf: (id: number) => string, selfId: number): void {
    const over = phase === RACE_PHASE.over;
    if (!over) {
      this.podium.hidden = true;
      return;
    }
    const foot = `próxima corrida em ${Math.ceil(clock / 10)}`;
    if (!this.podium.hidden) {
      text(this.podium.querySelector('p')!, foot);
      return;
    }
    this.podium.hidden = false;
    const title = this.podium.querySelector('strong')!;
    text(title, racers[0]?.[0] === selfId ? 'você ganhou!' : `${nameOf(racers[0]?.[0] ?? -1)} ganhou`);
    this.silly.dance(title);
    if (racers[0]?.[0] === selfId) this.silly.sheep();
    text(this.podium.querySelector('p')!, foot);
    this.podium.querySelector('ol')!.replaceChildren(...racers.map(([id, , place, , , finished]) => {
      const row = document.createElement('li');
      row.classList.toggle('own', id === selfId);
      row.append(Object.assign(document.createElement('b'), { textContent: `${place}º` }), Object.assign(document.createElement('span'), { textContent: nameOf(id) }), Object.assign(document.createElement('time'), { textContent: finished ? raceClock(finished) : 'não chegou' }));
      return row;
    }));
  }
}
