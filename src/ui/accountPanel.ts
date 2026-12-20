import type { Account } from '../account/account';
import type { AddFriendResult, Friend, OpenRoom, Showcase } from '../account/client';
import { find } from './dom';
import { ProfileCard } from './profileCard';
import { SignIn } from './signIn';
import { portrait, type TrophyIcons } from './trophies';

const REFRESH_MS = 15_000;
const ADD_RESULTS: Record<AddFriendResult, string> = {
  sent: 'pedido enviado.',
  accepted: 'agora vocês são amigos.',
  friends: 'vocês já são amigos.',
  missing: 'não achei ninguém com esse nome.',
  self: 'esse é você.',
  full: 'sua lista de amigos está cheia.',
};

interface PanelEvents {
  onRooms(rooms: readonly OpenRoom[], friends: readonly Friend[]): void;
  onJoin(code: string): void;
}

/** Página "conta e amigos". */
export class AccountPanel {
  private readonly root = find<HTMLElement>('#account');
  private readonly signIn: SignIn;
  private readonly profile = find<HTMLElement>('#profile');
  private readonly status = find<HTMLElement>('#account-status');
  private readonly list = find<HTMLElement>('#friend-list');
  private readonly card: ProfileCard;
  private readonly showcases = new Map<string, Showcase>();
  private dates = new Map<string, string>();
  private readonly adding = find<HTMLFormElement>('#add-friend');

  constructor(
    private readonly account: Account,
    private readonly events: PanelEvents,
  ) {
    this.signIn = new SignIn(account);
    this.card = new ProfileCard(account, (progress, action) => this.run(progress, action));
    find('#sign-out').addEventListener('click', () => this.run('saindo', () => account.signOut()));

    this.onSubmit('#change-password', 'trocando a senha', async () => {
      const [current, next] = [find<HTMLInputElement>('#old-password'), find<HTMLInputElement>('#new-password')];
      await (await account.client()).changePassword(account.name!, current.value, next.value);
      current.value = next.value = '';
      return 'senha trocada.';
    });
    this.onSubmit('#delete-account', 'apagando a conta', async () => {
      const password = find<HTMLInputElement>('#delete-password');
      await account.deleteAccount(password.value);
      password.value = '';
      return 'conta apagada.';
    });
    this.onSubmit('#add-friend', 'procurando', async () => {
      const friend = find<HTMLInputElement>('#friend-name');
      const name = friend.value.trim();
      if (!name) return ADD_RESULTS.missing;
      const result = await (await account.client()).addFriend(name);
      friend.value = '';
      await this.refresh();
      return ADD_RESULTS[result];
    });

    setInterval(() => {
      if (account.name && !document.hidden && !document.body.classList.contains('playing')) void this.refresh();
    }, REFRESH_MS);
  }

  setIcons(icons: TrophyIcons): void {
    this.card.setIcons(icons);
  }

  /** Saiu conquista nova, ou a conta trouxe algumas. */
  showTrophies(): void {
    this.card.show();
  }

  /** Mostra o lado certo: formulário de entrada ou a conta aberta. */
  show(): void {
    const { name } = this.account;
    this.root.classList.toggle('signed-out', name === null);
    find<HTMLElement>('#sign-in').hidden = name !== null;
    for (const part of [this.profile, this.adding, find<HTMLElement>('#friends')]) part.hidden = name === null;
    this.signIn.reset();
    this.card.show();
    this.showcases.clear();
    this.dates.clear();
    this.list.replaceChildren();
    if (!name) return;
    find('#profile-name').textContent = name;
    void this.refresh();
  }

  private onSubmit(selector: string, progress: string, action: () => Promise<string>): void {
    find<HTMLFormElement>(selector).addEventListener('submit', (e) => {
      e.preventDefault();
      this.run(progress, action);
    });
  }

  private run(progress: string, action: () => Promise<string | void>): void {
    const buttons = [...document.querySelectorAll<HTMLButtonElement>('#account button')];
    for (const button of buttons) button.disabled = true;
    this.say(progress);
    action()
      .then((message) => this.say(message ?? ''))
      .catch((error: Error) => this.say(error.message))
      .finally(() => {
        for (const button of buttons) button.disabled = false;
      });
  }

  say(message: string): void {
    this.status.textContent = message;
  }

  async refresh(): Promise<void> {
    const client = await this.account.client();
    const [friends, rooms] = await Promise.all([client.listFriends(), client.listRooms()]).catch(() => [null, null]);
    if (!friends || !rooms || !this.account.name) return;
    await this.fetchShowcases(friends).catch(() => undefined);
    this.events.onRooms(rooms, friends);
    this.list.replaceChildren(...friends.map((friend) => this.row(friend)));
    if (friends.length === 0) this.list.append(Object.assign(document.createElement('li'), { textContent: 'ninguém ainda. peça o nome de alguém do grupo.' }));
  }

  /** Só baixa a vitrine de quem mudou desde a última vez. */
  private async fetchShowcases(friends: readonly Friend[]): Promise<void> {
    const client = await this.account.client();
    const dates = await client.showcaseDates();
    const changed = friends.filter(({ id }) => dates.has(id) && dates.get(id) !== this.dates.get(id)).map(({ id }) => id);
    if (changed.length > 0) for (const [id, showcase] of await client.loadShowcases(changed)) this.showcases.set(id, showcase);
    this.dates = dates;
  }

  private row({ id, name, state, room }: Friend): HTMLLIElement {
    const row = document.createElement('li');
    const label = document.createElement('div');
    const detail = { friend: room ? 'numa sala aberta' : 'amigo', sent: 'pedido enviado', received: 'quer ser seu amigo' }[state];
    label.append(name, Object.assign(document.createElement('small'), { textContent: detail }));
    const showcase = this.showcases.get(id);
    const face = Object.assign(document.createElement('button'), { type: 'button', className: 'face', ariaLabel: `perfil de ${name}`, disabled: state !== 'friend' });
    face.append(portrait(name, showcase?.photo ?? null), label);
    face.addEventListener('click', () => this.card.openFriend(name, showcase));
    row.append(face);
    const button = (text: string, className: string, act: () => void) => {
      const element = Object.assign(document.createElement('button'), { type: 'button', className, textContent: text, ariaLabel: `${text}: ${name}` });
      element.addEventListener('click', act);
      row.append(element);
    };
    const change = (method: 'acceptFriend' | 'removeFriend') => () =>
      this.run('', async () => {
        await (await this.account.client())[method](id);
        await this.refresh();
      });
    if (room) button('entrar', 'solid', () => this.events.onJoin(room));
    if (state === 'received') button('aceitar', 'solid', change('acceptFriend'));
    button({ friend: 'desfazer', sent: 'cancelar', received: 'recusar' }[state], 'quiet', change('removeFriend'));
    return row;
  }
}
