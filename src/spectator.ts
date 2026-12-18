import type { PerspectiveCamera } from 'three';
import type { RemoteView } from './net/interpolation';
import type { Member } from './net/protocol';
import { PLAYER } from './sim/config';
import { find } from './ui/dom';

/** Segundos vendo o próprio tombo antes de ir pra câmera de alguém. */
const GRIEF = 2.2;

/** Quem morreu e só volta no próximo round assiste os amigos. Só vê inimigo se não sobrou ninguém do time. */
export class Spectator {
  private readonly caption = find<HTMLElement>('#spectate');
  private target: number | null = null;
  private dead = 0;
  private step = 0;

  get watching(): boolean {
    return this.target !== null;
  }

  /** Botão de atirar passa pro próximo, o de mirar volta. */
  next(way: 1 | -1): void {
    if (this.target !== null) this.step = way;
  }

  /** Devolve quem está sendo assistido, ou null se a câmera continua no próprio jogador. */
  update(waiting: boolean, others: readonly RemoteView[], members: readonly Member[], selfId: number, dt: number): RemoteView | null {
    this.dead = waiting ? this.dead + dt : 0;
    const teamOf = (id: number) => members.find((member) => member.id === id)?.team;
    const alive = others.filter((other) => !other.dead).sort((a, b) => a.id - b.id);
    const friends = alive.filter(({ id }) => teamOf(id) === teamOf(selfId));
    const list = friends.length > 0 ? friends : alive;
    const view = this.dead > GRIEF && list.length > 0 ? this.pick(list) : null;
    this.target = view?.id ?? null;
    this.step = 0;
    this.caption.hidden = view === null;
    const name = members.find((member) => member.id === view?.id)?.name ?? '';
    const text = this.caption.querySelector('strong')!;
    if (text.textContent !== name) text.textContent = name;
    return view;
  }

  private pick(list: readonly RemoteView[]): RemoteView {
    const at = list.findIndex(({ id }) => id === this.target);
    if (at < 0) return list[0];
    return list[(at + this.step + list.length) % list.length];
  }
}

/** Põe a câmera nos olhos de outro jogador. Quem quiser ver de trás chama placeCamera depois. */
export function lookThrough(camera: PerspectiveCamera, { x, y, z, yaw, pitch, crouched }: RemoteView): void {
  camera.position.set(x, y + (crouched ? PLAYER.crouchHeight : PLAYER.height) - PLAYER.eyeBelowTop, z);
  camera.rotation.set(pitch, yaw, 0);
}
