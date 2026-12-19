import { isTouch } from '../browser/device';
import { loadText, onSave, saveText } from '../browser/storage';
import type { AccountClient } from './client';

/** O que acompanha a pessoa de um computador pro outro. */
const SYNCED = ['settings', 'loadout', 'animal', 'keys', 'hotbar', 'crosshair', 'touch'];
/** Vídeo do celular não serve pro PC, nem o contrário: no toque, o que é do PC só passa de volta pra conta. */
const OWN_HERE = new Set(isTouch ? ['settings'] : []);
const SAVE_DELAY = 2000;
const HINT_KEY = 'account';

/** Quem está logado, e as opções dela guardadas no servidor. */
export class Account {
  name: string | null = null;
  onChange: () => void = () => {};
  /** A conta trouxe opções diferentes das deste navegador. */
  onSettings: () => void = () => {};
  private loading: Promise<AccountClient> | undefined;
  private saving: ReturnType<typeof setTimeout> | undefined;
  private receiving = false;
  private readonly kept: Record<string, unknown> = {};

  constructor() {
    onSave((key) => {
      if (this.name && !this.receiving && SYNCED.includes(key)) this.scheduleSave();
    });
  }

  client(): Promise<AccountClient> {
    this.loading ??= import('./client').then(({ AccountClient }) => new AccountClient());
    return this.loading;
  }

  /** Volta pra conta da última vez. Quem nunca teve conta não baixa nada. */
  async resume(): Promise<void> {
    if (!loadText(HINT_KEY)) return;
    await this.refresh((await this.client()).currentName());
  }

  async signUp(name: string, password: string): Promise<void> {
    const client = await this.client();
    await client.signUp(name, password);
    await this.refresh(client.currentName());
  }

  async signIn(name: string, password: string): Promise<void> {
    const client = await this.client();
    await client.signIn(name, password);
    await this.refresh(client.currentName());
  }

  async signOut(): Promise<void> {
    await this.flush();
    await (await this.client()).signOut();
    await this.refresh(Promise.resolve(null));
  }

  async deleteAccount(password: string): Promise<void> {
    if (!this.name) return;
    clearTimeout(this.saving);
    await (await this.client()).deleteAccount(this.name, password);
    await this.refresh(Promise.resolve(null));
  }

  private async refresh(name: Promise<string | null>): Promise<void> {
    this.name = await name;
    saveText(HINT_KEY, this.name ? '1' : '');
    if (this.name) await this.pullSettings();
    this.onChange();
  }

  private async pullSettings(): Promise<void> {
    const saved = await (await this.client()).loadSettings();
    if (!saved) {
      this.scheduleSave();
      return;
    }
    this.receiving = true;
    for (const key of SYNCED) {
      if (OWN_HERE.has(key)) {
        this.kept[key] = saved[key];
        continue;
      }
      const value = saved[key];
      if (typeof value === 'string') saveText(key, value);
    }
    this.onSettings();
    this.receiving = false;
  }

  private scheduleSave(): void {
    clearTimeout(this.saving);
    this.saving = setTimeout(() => void this.save(), SAVE_DELAY);
  }

  private async flush(): Promise<void> {
    clearTimeout(this.saving);
    await this.save();
  }

  private async save(): Promise<void> {
    if (!this.name) return;
    const data = Object.fromEntries(SYNCED.flatMap((key) => {
      if (OWN_HERE.has(key)) return typeof this.kept[key] === 'string' ? [[key, this.kept[key]]] : [];
      const value = loadText(key);
      return value === null ? [] : [[key, value]];
    }));
    await (await this.client()).saveSettings(data).catch(() => undefined);
  }
}
