import type { Account } from '../account/account';
import type { AddFriendResult, Friend, OpenRoom } from '../account/client';
import { find } from './dom';

const NAME_RULE = /^[A-Za-z0-9_]{3,16}$/;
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
  onRooms(rooms: readonly OpenRoom[]): void;
  onJoin(code: string): void;
}

/** Página "conta e amigos". */
export class AccountPanel {
  private readonly signIn = find<HTMLFormElement>('#sign-in');
  private readonly profile = find<HTMLElement>('#profile');
  private readonly name = find<HTMLInputElement>('#account-name');
  private readonly password = find<HTMLInputElement>('#account-password');
  private readonly status = find<HTMLElement>('#account-status');
  private readonly list = find<HTMLElement>('#friend-list');
  private readonly adding = find<HTMLFormElement>('#add-friend');

  constructor(
    private readonly account: Account,
    private readonly events: PanelEvents,
  ) {
    this.signIn.addEventListener('submit', (e) => {
      e.preventDefault();
      this.enter('entrando', () => account.signIn(this.name.value.trim(), this.password.value));
    });
    find('#create-account').addEventListener('click', () => this.enter('criando a conta', () => account.signUp(this.name.value.trim(), this.password.value)));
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
      if (!NAME_RULE.test(name)) return ADD_RESULTS.missing;
      const result = await (await account.client()).addFriend(name);
      friend.value = '';
      await this.refresh();
      return ADD_RESULTS[result];
    });

    setInterval(() => {
      if (account.name && !document.hidden && !document.body.classList.contains('playing')) void this.refresh();
    }, REFRESH_MS);
  }

  /** Mostra o lado certo: formulário de entrada ou a conta aberta. */
  show(): void {
    const { name } = this.account;
    this.signIn.hidden = name !== null;
    this.profile.hidden = name === null;
    this.adding.hidden = name === null;
    find<HTMLElement>('#friends-hint').hidden = name !== null;
    this.password.value = '';
    this.list.replaceChildren();
    if (!name) return;
    find('#profile-name').textContent = name;
    void this.refresh();
  }

  private enter(progress: string, action: () => Promise<void>): void {
    if (!NAME_RULE.test(this.name.value.trim())) {
      this.say('o nome vai de 3 a 16 letras, números ou _.');
      this.name.focus();
      return;
    }
    if (!this.password.value) {
      this.say('falta a senha.');
      this.password.focus();
      return;
    }
    this.run(progress, action);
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

  private async refresh(): Promise<void> {
    const client = await this.account.client();
    const [friends, rooms] = await Promise.all([client.listFriends(), client.listRooms()]).catch(() => [null, null]);
    if (!friends || !rooms || !this.account.name) return;
    this.events.onRooms(rooms);
    this.list.replaceChildren(...friends.map((friend) => this.row(friend)));
    if (friends.length === 0) this.list.append(Object.assign(document.createElement('li'), { textContent: 'ninguém ainda. peça o nome de alguém do grupo.' }));
  }

  private row({ id, name, state, room }: Friend): HTMLLIElement {
    const row = document.createElement('li');
    const label = document.createElement('div');
    const detail = { friend: room ? 'numa sala aberta' : 'amigo', sent: 'pedido enviado', received: 'quer ser seu amigo' }[state];
    label.append(name, Object.assign(document.createElement('small'), { textContent: detail }));
    row.append(label);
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
