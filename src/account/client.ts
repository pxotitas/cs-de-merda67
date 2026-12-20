import { isPhoto } from './photo';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/**
 * Endereço e chave publicável: feitos pra ficar no navegador. Quem protege os dados
 * são as regras do banco, em supabase/migrations. A chave de serviço nunca entra aqui.
 */
const URL = 'https://zqaapaadkrolfbpxkyoo.supabase.co';
const PUBLISHABLE_KEY = 'sb_publishable_nHrKDHVXqEO0pk0QrnAKsQ_xMcF55rM';
/** A conta é só nome e senha. O e-mail existe porque o serviço de login exige um, e nunca recebe nada. */
/** Parte do login de quem já tem conta: não muda com o nome do jogo. */
const emailOf = (name: string) => `${name.toLowerCase()}@shitty-fps.invalid`;

export interface Friend {
  id: string;
  name: string;
  state: 'friend' | 'sent' | 'received';
  /** Código da sala em que está, se for amigo e a sala estiver aberta pra você. */
  room: string | null;
}

/** O que aparece no perfil de alguém. */
export interface Showcase {
  photo: string | null;
  achievements: string[];
}

export interface OpenRoom {
  code: string;
  host: string;
  visibility: 'public' | 'friends';
  map: string;
  players: number;
}

export type AddFriendResult = 'sent' | 'accepted' | 'friends' | 'missing' | 'self' | 'full';

/** Erro com texto pronto pra mostrar. */
export class AccountError extends Error {}

const OFFLINE = 'sem conexão com o servidor de contas. tenta de novo.';

/** Conversa com o servidor de contas. Só é baixado quando alguém usa conta. */
export class AccountClient {
  private readonly supabase: SupabaseClient = createClient(URL, PUBLISHABLE_KEY);

  async currentName(): Promise<string | null> {
    const { data } = await this.supabase.auth.getSession();
    if (!data.session) return null;
    const { data: profile, error } = await this.supabase.from('profiles').select('name').eq('id', data.session.user.id).maybeSingle();
    if (error) throw new AccountError(OFFLINE);
    if (profile) return profile.name as string;
    await this.signOut();
    return null;
  }

  async signUp(name: string, password: string): Promise<void> {
    const response = await fetch(`${URL}/functions/v1/signup`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', apikey: PUBLISHABLE_KEY },
      body: JSON.stringify({ name, password }),
    }).catch(() => {
      throw new AccountError(OFFLINE);
    });
    if (!response.ok) {
      const { error } = (await response.json().catch(() => ({}))) as { error?: string };
      throw new AccountError(error ?? OFFLINE);
    }
    await this.signIn(name, password);
  }

  async signIn(name: string, password: string): Promise<void> {
    const { error } = await this.supabase.auth.signInWithPassword({ email: emailOf(name), password });
    if (!error) return;
    if (error.status === 429) throw new AccountError('muitas tentativas. espera uns minutos.');
    // Mesma mensagem pros dois casos, pra não contar quais nomes existem.
    throw new AccountError(error.status === 400 ? 'nome ou senha errados.' : OFFLINE);
  }

  async signOut(): Promise<void> {
    await this.supabase.auth.signOut({ scope: 'local' });
  }

  async changePassword(name: string, current: string, next: string): Promise<void> {
    await this.signIn(name, current);
    const { error } = await this.supabase.auth.updateUser({ password: next });
    if (error) throw new AccountError('essa senha não serve. tenta outra, maior.');
    // Quem tiver entrado em outro lugar com a senha antiga sai.
    await this.supabase.auth.signOut({ scope: 'others' });
  }

  async deleteAccount(name: string, password: string): Promise<void> {
    await this.signIn(name, password);
    await this.call('delete_account');
    await this.signOut();
  }

  async loadSettings(): Promise<Record<string, unknown> | null> {
    const { data, error } = await this.supabase.from('settings').select('data').maybeSingle();
    if (error) throw new AccountError(OFFLINE);
    return (data?.data as Record<string, unknown> | undefined) ?? null;
  }

  async saveSettings(data: Record<string, string>): Promise<void> {
    const { error } = await this.supabase.from('settings').upsert({ data, updated_at: new Date().toISOString() });
    if (error) throw new AccountError(OFFLINE);
  }

  /** Quando cada vitrine que dá pra ver mudou pela última vez. É leve, então serve pra saber quais baixar. */
  async showcaseDates(): Promise<Map<string, string>> {
    const { data, error } = await this.supabase.from('showcases').select('user_id, updated_at');
    if (error) throw new AccountError(OFFLINE);
    return new Map(data.map(({ user_id, updated_at }) => [user_id as string, updated_at as string]));
  }

  async loadShowcases(ids: readonly string[]): Promise<Map<string, Showcase>> {
    const { data, error } = await this.supabase.from('showcases').select('user_id, photo, achievements').in('user_id', [...ids]);
    if (error) throw new AccountError(OFFLINE);
    return new Map(data.map(({ user_id, photo, achievements }) => [user_id as string, { photo: isPhoto(photo) ? photo : null, achievements: String(achievements).split(',').filter(Boolean) }]));
  }

  async ownShowcase(): Promise<Showcase | null> {
    const { data } = await this.supabase.auth.getSession();
    const id = data.session?.user.id;
    return id ? ((await this.loadShowcases([id])).get(id) ?? null) : null;
  }

  async saveShowcase({ photo, achievements }: Partial<Showcase>): Promise<void> {
    const change = { ...(photo !== undefined && { photo }), ...(achievements && { achievements: achievements.join(',') }) };
    const { error } = await this.supabase.from('showcases').upsert(change);
    if (error) throw new AccountError(OFFLINE);
  }

  listFriends = () => this.call<Friend[]>('list_friends');
  addFriend = (name: string) => this.call<AddFriendResult>('add_friend', { friend_name: name });
  acceptFriend = (id: string) => this.call<void>('accept_friend', { other: id });
  removeFriend = (id: string) => this.call<void>('remove_friend', { other: id });

  listRooms = () => this.call<OpenRoom[]>('list_rooms');
  closeRoom = () => this.call<void>('close_room');
  publishRoom = ({ code, visibility, map, players }: Omit<OpenRoom, 'host'>) =>
    this.call<void>('publish_room', { room_code: code, room_visibility: visibility, room_map: map, room_players: players });

  /** Bilhete que prova pro host quem está entrando. null se a sala não está publicada. */
  requestTicket = (code: string) => this.call<string | null>('request_ticket', { room_code: code });

  async redeemTicket(ticket: string): Promise<string | null> {
    const rows = await this.call<{ name: string }[]>('redeem_ticket', { ticket });
    return rows[0]?.name ?? null;
  }

  private async call<T>(name: string, args: Record<string, unknown> = {}): Promise<T> {
    const { data, error } = await this.supabase.rpc(name, args);
    if (error) throw new AccountError(error.code === 'P0001' ? error.message : OFFLINE);
    return data as T;
  }
}
