import { ACHIEVEMENTS } from '../achievements/list';
import { loadProgress, unlocked } from '../achievements/progress';
import type { Account } from '../account/account';
import { shrinkPhoto } from '../account/photo';
import type { Showcase } from '../account/client';
import { find } from './dom';
import { portrait, trophyShelf, type TrophyIcons } from './trophies';

/** Foto e conquistas: as suas na página da conta, e as de um amigo numa janela. */
export class ProfileCard {
  private icons: TrophyIcons | null = null;
  private readonly shelf = find('#trophy-list');
  private readonly count = find('#trophy-count');
  private readonly frame = find('#own-portrait');
  private readonly file = find<HTMLInputElement>('#photo-file');
  private readonly remove = find<HTMLButtonElement>('#remove-photo');
  private readonly friend = find<HTMLDialogElement>('#friend-card');

  constructor(private readonly account: Account, run: (progress: string, action: () => Promise<string | void>) => void) {
    find('#pick-photo').addEventListener('click', () => this.file.click());
    this.file.addEventListener('change', () => {
      const [file] = this.file.files ?? [];
      this.file.value = '';
      if (!file) return;
      run('guardando a foto', async () => {
        await account.setPhoto(await shrinkPhoto(file));
        this.show();
        return 'foto nova no ar.';
      });
    });
    this.remove.addEventListener('click', () =>
      run('tirando a foto', async () => {
        await account.setPhoto(null);
        this.show();
        return 'foto tirada.';
      }),
    );
    find('#close-friend').addEventListener('click', () => this.friend.close());
    this.friend.addEventListener('click', (e) => {
      if (e.target === this.friend) this.friend.close();
    });
  }

  setIcons(icons: TrophyIcons): void {
    this.icons = icons;
    this.show();
  }

  show(): void {
    const progress = loadProgress();
    const done = new Set(unlocked(progress));
    this.count.textContent = `${done.size} de ${ACHIEVEMENTS.length}`;
    this.shelf.replaceChildren(...trophyShelf(done, this.icons, progress));
    const { name, photo } = this.account;
    this.frame.replaceChildren(portrait(name ?? '', photo));
    this.remove.hidden = photo === null;
  }

  openFriend(name: string, showcase: Showcase | undefined): void {
    const known = new Set(ACHIEVEMENTS.map(({ id }) => id));
    const done = new Set((showcase?.achievements ?? []).filter((id) => known.has(id)));
    find('#friend-portrait').replaceChildren(portrait(name, showcase?.photo ?? null));
    find('#friend-title').textContent = name;
    find('#friend-count').textContent = done.size > 0 ? `${done.size} de ${ACHIEVEMENTS.length} conquistas` : 'nenhuma conquista ainda.';
    find('#friend-trophies').replaceChildren(...trophyShelf(done, this.icons, null).slice(0, done.size));
    this.friend.showModal();
  }
}
