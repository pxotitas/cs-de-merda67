-- Contas, amigos e salas. Regra geral: o navegador só lê o que as policies deixam,
-- e toda escrita sensível passa por uma função daqui, que confere quem está pedindo.

create extension if not exists citext with schema extensions;

create schema private;
revoke all on schema private from public, anon, authenticated;

-- Tabelas ------------------------------------------------------------------

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name extensions.citext not null unique check (name::text ~ '^[A-Za-z0-9_]{3,16}$'),
  created_at timestamptz not null default now()
);

create table public.settings (
  user_id uuid primary key default auth.uid() references public.profiles on delete cascade,
  data jsonb not null check (jsonb_typeof(data) = 'object' and octet_length(data::text) <= 8192),
  updated_at timestamptz not null default now()
);

create table public.friendships (
  requester uuid not null references public.profiles on delete cascade,
  addressee uuid not null references public.profiles on delete cascade,
  accepted boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (requester, addressee),
  check (requester <> addressee)
);
create unique index friendships_pair on public.friendships (least(requester, addressee), greatest(requester, addressee));
create index friendships_addressee on public.friendships (addressee);

create table public.rooms (
  host uuid primary key references public.profiles on delete cascade,
  code text not null unique check (code ~ '^[A-Z2-9]{6}$'),
  visibility text not null check (visibility in ('public', 'friends')),
  map text not null check (map ~ '^[a-z]{1,20}$'),
  players smallint not null check (players between 1 and 10),
  seen_at timestamptz not null default now()
);

-- Entrada numa sala: prova pro host quem é a pessoa. Guarda só o hash, e vale uma vez.
create table private.tickets (
  hash bytea primary key,
  host uuid not null references public.profiles on delete cascade,
  guest uuid not null references public.profiles on delete cascade,
  expires_at timestamptz not null
);
create index tickets_guest on private.tickets (guest);
create index tickets_host on private.tickets (host);

create table private.attempts (
  subject text not null,
  at timestamptz not null default now()
);
create index attempts_subject on private.attempts (subject, at);

alter table private.tickets enable row level security;
alter table private.attempts enable row level security;

-- Ajudantes ----------------------------------------------------------------

create function private.are_friends(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.friendships
    where accepted and ((requester = a and addressee = b) or (requester = b and addressee = a))
  );
$$;

create function private.are_related(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.friendships
    where (requester = a and addressee = b) or (requester = b and addressee = a)
  );
$$;

-- Conta uma tentativa e recusa quando passa do limite no período.
create function private.limit_rate(subject text, allowed integer, period interval) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended(subject, 0));
  delete from private.attempts where at < now() - interval '1 day';
  if (select count(*) from private.attempts a where a.subject = limit_rate.subject and a.at > now() - period) >= allowed then
    raise exception 'calma, muitas tentativas. espera um pouco.' using errcode = 'P0001', hint = 'rate';
  end if;
  insert into private.attempts (subject) values (limit_rate.subject);
end;
$$;

create function private.require_user() returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null or not exists (select 1 from public.profiles where id = me) then
    raise exception 'entre na sua conta primeiro.' using errcode = 'P0001';
  end if;
  return me;
end;
$$;

grant usage on schema private to authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.are_friends(uuid, uuid), private.are_related(uuid, uuid) to authenticated;

-- Leitura ------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.settings enable row level security;
alter table public.friendships enable row level security;
alter table public.rooms enable row level security;

revoke all on public.profiles, public.settings, public.friendships, public.rooms from anon, authenticated;
grant select on public.profiles, public.friendships, public.rooms to authenticated;
grant select, insert, update on public.settings to authenticated;

create policy "vê a si e a quem é ou pediu pra ser amigo" on public.profiles for select to authenticated
  using (id = (select auth.uid()) or private.are_related(id, (select auth.uid())));

create policy "lê as próprias opções" on public.settings for select to authenticated
  using (user_id = (select auth.uid()));
create policy "cria as próprias opções" on public.settings for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "muda as próprias opções" on public.settings for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "vê as próprias amizades" on public.friendships for select to authenticated
  using ((select auth.uid()) in (requester, addressee));

create policy "vê a própria sala" on public.rooms for select to authenticated
  using (host = (select auth.uid()));

-- Amigos -------------------------------------------------------------------

-- Responde com texto em vez de erro: um erro desfaria a contagem de tentativas.
create function public.add_friend(friend_name text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_user();
  other uuid;
  existing public.friendships;
begin
  perform private.limit_rate('friend:' || me, 20, interval '1 hour');
  select id into other from public.profiles where name = friend_name::extensions.citext;
  if other is null then return 'missing'; end if;
  if other = me then return 'self'; end if;

  select * into existing from public.friendships
    where (requester = me and addressee = other) or (requester = other and addressee = me);
  if existing.requester = other and not existing.accepted then
    update public.friendships set accepted = true where requester = other and addressee = me;
    return 'accepted';
  end if;
  if existing.requester is not null then return case when existing.accepted then 'friends' else 'sent' end; end if;

  if (select count(*) from public.friendships where requester = me or addressee = me) >= 200 then
    return 'full';
  end if;
  insert into public.friendships (requester, addressee) values (me, other);
  return 'sent';
end;
$$;

create function public.accept_friend(other uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_user();
begin
  update public.friendships set accepted = true where requester = other and addressee = me;
end;
$$;

-- Recusa um pedido, cancela o que mandou ou desfaz a amizade.
create function public.remove_friend(other uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_user();
begin
  delete from public.friendships
    where (requester = me and addressee = other) or (requester = other and addressee = me);
end;
$$;

create function public.list_friends()
returns table (id uuid, name text, state text, room text)
language sql stable security definer set search_path = '' as $$
  select p.id, p.name::text,
    case when f.accepted then 'friend' when f.requester = auth.uid() then 'sent' else 'received' end,
    case when f.accepted then r.code end
  from public.friendships f
  join public.profiles p on p.id = case when f.requester = auth.uid() then f.addressee else f.requester end
  left join public.rooms r on r.host = p.id and r.seen_at > now() - interval '50 seconds'
  where auth.uid() in (f.requester, f.addressee)
  order by f.accepted, p.name;
$$;

-- Salas --------------------------------------------------------------------

create function public.publish_room(room_code text, room_visibility text, room_map text, room_players integer) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_user();
begin
  insert into public.rooms (host, code, visibility, map, players)
  values (me, room_code, room_visibility, room_map, room_players)
  on conflict (host) do update
    set code = excluded.code, visibility = excluded.visibility, map = excluded.map, players = excluded.players, seen_at = now();
end;
$$;

create function public.close_room() returns void
language sql security definer set search_path = '' as $$
  delete from public.rooms where host = auth.uid();
$$;

-- Salas que esta pessoa pode ver: as públicas e as dos amigos.
create function public.list_rooms()
returns table (code text, host text, visibility text, map text, players smallint)
language sql stable security definer set search_path = '' as $$
  select r.code, p.name::text, r.visibility, r.map, r.players
  from public.rooms r join public.profiles p on p.id = r.host
  where auth.uid() is not null and r.host <> auth.uid() and r.seen_at > now() - interval '50 seconds'
    and (r.visibility = 'public' or private.are_friends(r.host, auth.uid()))
  order by private.are_friends(r.host, auth.uid()) desc, r.players desc
  limit 50;
$$;

-- Devolve um bilhete de uso único, que a pessoa entrega ao host pra provar quem é.
-- 'denied' se a sala é só pra amigos, null se ela não está publicada.
create function public.request_ticket(room_code text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_user();
  room public.rooms;
  ticket text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  perform private.limit_rate('ticket:' || me, 30, interval '10 minutes');
  select * into room from public.rooms where code = room_code and seen_at > now() - interval '50 seconds';
  if room.host is null then return null; end if;
  if room.visibility = 'friends' and not private.are_friends(room.host, me) then
    return 'denied';
  end if;
  delete from private.tickets where guest = me or expires_at < now();
  insert into private.tickets (hash, host, guest, expires_at)
    values (extensions.digest(ticket, 'sha256'), room.host, me, now() + interval '1 minute');
  return ticket;
end;
$$;

-- Só o dono da sala consegue usar o bilhete, e só uma vez.
create function public.redeem_ticket(ticket text)
returns table (id uuid, name text)
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_user();
  visitor uuid;
begin
  delete from private.tickets t
    where t.hash = extensions.digest(ticket, 'sha256') and t.host = me and t.expires_at > now()
    returning t.guest into visitor;
  return query select p.id, p.name::text from public.profiles p where p.id = visitor;
end;
$$;

-- Conta --------------------------------------------------------------------

create function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := private.require_user();
begin
  delete from auth.users where id = me;
end;
$$;

-- Usadas só pela função de cadastro, com a chave de serviço.
create function public.count_signup(ip_hash text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.limit_rate('signup:' || ip_hash, 5, interval '1 hour');
  perform private.limit_rate('signup:todos', 200, interval '1 day');
end;
$$;

create function public.create_profile(user_id uuid, user_name text) returns void
language sql security definer set search_path = '' as $$
  insert into public.profiles (id, name) values (user_id, user_name);
$$;

-- Cadastro direto na API de login fica fechado: só passa quem vem da nossa função.
create function private.guard_signup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.raw_app_meta_data ->> 'origin' is distinct from 'signup-function' then
    raise exception 'cadastro só pelo jogo.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger guard_signup before insert on auth.users for each row execute function private.guard_signup();

-- O nome é a identidade: ninguém troca o e-mail interno da conta por fora.
create function private.guard_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email is distinct from old.email or new.email_change <> '' or new.phone is distinct from old.phone or new.phone_change <> '' then
    raise exception 'esse dado não pode ser trocado.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
create trigger guard_email before update on auth.users for each row execute function private.guard_email();

-- Por padrão o Postgres deixa qualquer um executar função nova. Fecha tudo e abre só o necessário.
revoke execute on all functions in schema public from public, anon, authenticated;
revoke execute on all functions in schema private from public, anon;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;
alter default privileges in schema public revoke all on tables from anon, authenticated;
grant execute on function
  public.add_friend(text), public.accept_friend(uuid), public.remove_friend(uuid), public.list_friends(),
  public.publish_room(text, text, text, integer), public.close_room(), public.list_rooms(),
  public.request_ticket(text), public.redeem_ticket(text), public.delete_account()
  to authenticated;
grant execute on function public.count_signup(text), public.create_profile(uuid, text) to service_role;
