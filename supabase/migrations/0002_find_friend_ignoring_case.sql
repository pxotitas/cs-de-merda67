-- Com search_path vazio, o "=" comum comparava como texto e diferenciava maiúsculas.
create or replace function public.add_friend(friend_name text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.require_user();
  other uuid;
  existing public.friendships;
begin
  perform private.limit_rate('friend:' || me, 20, interval '1 hour');
  select id into other from public.profiles where name operator(extensions.=) friend_name::extensions.citext;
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
