-- O serviço de login grava o usuário primeiro e os metadados depois, então conferir
-- os metadados na inserção recusava todo mundo. Agora a função avisa antes quem vai criar.

create table private.expected_signups (
  email text primary key,
  expires_at timestamptz not null
);
alter table private.expected_signups enable row level security;

create function public.expect_signup(user_email text) returns void
language sql security definer set search_path = '' as $$
  delete from private.expected_signups where expires_at < now();
  insert into private.expected_signups (email, expires_at) values (lower(user_email), now() + interval '1 minute')
    on conflict (email) do update set expires_at = excluded.expires_at;
$$;
revoke execute on function public.expect_signup(text) from public, anon, authenticated;
grant execute on function public.expect_signup(text) to service_role;

create or replace function private.guard_signup() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from private.expected_signups where email = lower(new.email) and expires_at > now();
  if not found then
    raise exception 'cadastro só pelo jogo.' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
