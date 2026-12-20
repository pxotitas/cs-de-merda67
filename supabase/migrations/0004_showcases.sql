-- Vitrine do perfil: foto e conquistas. Só a própria pessoa muda, e só amigo aceito vê.

create table public.showcases (
  user_id uuid primary key default auth.uid() references public.profiles on delete cascade,
  -- A foto chega já encolhida pelo jogo. O formato é conferido aqui pra nunca virar link de fora.
  photo text check (octet_length(photo) <= 20000 and photo ~ '^data:image/(webp|jpeg|png);base64,[A-Za-z0-9+/]+=*$'),
  achievements text not null default '' check (octet_length(achievements) <= 2000 and achievements ~ '^([a-z0-9-]{1,24}(,[a-z0-9-]{1,24})*)?$'),
  updated_at timestamptz not null default now()
);

create function private.stamp_showcase() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function private.stamp_showcase() from public, anon, authenticated;
create trigger stamp_showcase before insert or update on public.showcases
  for each row execute function private.stamp_showcase();

alter table public.showcases enable row level security;
revoke all on public.showcases from anon, authenticated;
grant select, insert, update on public.showcases to authenticated;

create policy "vê a própria vitrine e a dos amigos" on public.showcases for select to authenticated
  using (user_id = (select auth.uid()) or private.are_friends(user_id, (select auth.uid())));
create policy "cria a própria vitrine" on public.showcases for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "muda a própria vitrine" on public.showcases for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- As pistas de kart têm hífen no nome, e sem isso a sala delas não aparecia na lista.
alter table public.rooms drop constraint rooms_map_check;
alter table public.rooms add constraint rooms_map_check check (map ~ '^[a-z-]{1,30}$');
