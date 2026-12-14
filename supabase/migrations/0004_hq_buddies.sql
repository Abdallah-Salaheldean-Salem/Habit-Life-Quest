-- Habit Quest: the buddy. One friend, linked by Character ID; each sees the
-- other's hero, whether they showed up today, and their day streak. Nothing
-- else (no quests, shadows, XP or history). Either can end it any time.
--
-- The three tables are closed to the public API; signed-in players reach them
-- only through the functions below, which act as auth.uid().

create table if not exists public.hq_buddies (
  id uuid primary key default gen_random_uuid(),
  requester uuid not null references auth.users(id) on delete cascade,
  recipient uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'active')),
  created_at timestamptz not null default now(),
  check (requester <> recipient)
);
create unique index if not exists hq_buddies_pair on public.hq_buddies (least(requester, recipient), greatest(requester, recipient));
create index if not exists hq_buddies_recipient on public.hq_buddies (recipient);

-- What a buddy may see of you, published by your own app.
create table if not exists public.hq_buddy_status (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  hero jsonb not null default '{}'::jsonb,
  day date,
  showed_up boolean not null default false,
  streak integer not null default 0,
  updated_at timestamptz not null default now()
);

-- One cheer a day, from you to your buddy.
create table if not exists public.hq_buddy_cheers (
  from_user uuid not null references auth.users(id) on delete cascade,
  to_user uuid not null references auth.users(id) on delete cascade,
  day date not null,
  pushed boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (from_user, day)
);
create index if not exists hq_buddy_cheers_to on public.hq_buddy_cheers (to_user, day);

alter table public.hq_buddies enable row level security;
alter table public.hq_buddy_status enable row level security;
alter table public.hq_buddy_cheers enable row level security;
revoke all on table public.hq_buddies, public.hq_buddy_status, public.hq_buddy_cheers from anon, authenticated;

-- A player's Character ID in display form (name#4821).
create or replace function public.hq_char_id(p_user uuid)
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select regexp_replace(coalesce(nullif(u.raw_user_meta_data ->> 'character_id', ''), split_part(u.email, '@', 1)), '-(\d{3,5})$', '#\1')
  from auth.users u where u.id = p_user;
$$;
revoke all on function public.hq_char_id(uuid) from public, anon, authenticated;

create or replace function public.hq_active_buddy(p_user uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select case when b.requester = p_user then b.recipient else b.requester end
  from public.hq_buddies b
  where b.status = 'active' and (b.requester = p_user or b.recipient = p_user)
  limit 1;
$$;
revoke all on function public.hq_active_buddy(uuid) from public, anon, authenticated;

-- Everything the buddy card needs, in one call.
create or replace function public.hq_buddy_state(p_day date default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  other uuid;
  pair_id uuid;
  out_row record;
  st record;
  today date := coalesce(p_day, (now() at time zone 'utc')::date);
begin
  if me is null then return null; end if;
  select b.id, case when b.requester = me then b.recipient else b.requester end
    into pair_id, other
    from public.hq_buddies b
    where b.status = 'active' and (b.requester = me or b.recipient = me)
    limit 1;
  select b.id, public.hq_char_id(b.recipient) as character_id into out_row
    from public.hq_buddies b where b.status = 'pending' and b.requester = me limit 1;
  select s.* into st from public.hq_buddy_status s where s.user_id = other;
  return jsonb_build_object(
    'me', public.hq_char_id(me),
    'buddy', case when other is null then null else jsonb_build_object(
      'pair', pair_id,
      'character_id', public.hq_char_id(other),
      'name', coalesce(st.name, ''),
      'hero', coalesce(st.hero, '{}'::jsonb),
      'day', st.day,
      'showed_up', coalesce(st.showed_up, false),
      'streak', coalesce(st.streak, 0),
      'cheered_me', exists (select 1 from public.hq_buddy_cheers c where c.from_user = other and c.to_user = me and c.day >= today - 1),
      'i_cheered', exists (select 1 from public.hq_buddy_cheers c where c.from_user = me and c.day = today)
    ) end,
    'outgoing', case when out_row.id is null then null else jsonb_build_object('id', out_row.id, 'character_id', out_row.character_id) end,
    'incoming', coalesce((
      select jsonb_agg(jsonb_build_object('id', b.id, 'character_id', public.hq_char_id(b.requester)) order by b.created_at)
      from public.hq_buddies b where b.status = 'pending' and b.recipient = me
    ), '[]'::jsonb)
  );
end;
$$;

-- Publish what your buddy may see. Bounded so it can't carry anything else.
create or replace function public.hq_buddy_publish(p_name text, p_hero jsonb, p_day date, p_showed_up boolean, p_streak integer)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare me uuid := auth.uid();
begin
  if me is null then return; end if;
  if p_hero is null or jsonb_typeof(p_hero) <> 'object' or octet_length(p_hero::text) > 4000 then p_hero := '{}'::jsonb; end if;
  insert into public.hq_buddy_status (user_id, name, hero, day, showed_up, streak, updated_at)
  values (me, left(coalesce(p_name, ''), 40), p_hero, p_day, coalesce(p_showed_up, false), least(greatest(coalesce(p_streak, 0), 0), 100000), now())
  on conflict (user_id) do update set
    name = excluded.name, hero = excluded.hero, day = excluded.day,
    showed_up = excluded.showed_up, streak = excluded.streak, updated_at = now();
end;
$$;

-- Ask someone to be your buddy. If they already asked you, you're linked.
-- Returns: sent | linked | not_found | self | you_have_buddy | they_have_buddy | already_sent
create or replace function public.hq_buddy_request(p_character_id text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  them uuid;
  mine record;
begin
  if me is null then return 'not_found'; end if;
  select u.id into them from auth.users u
    where u.email = lower(trim(replace(coalesce(p_character_id, ''), '#', '-'))) || '@habitquest.app';
  if them is null then return 'not_found'; end if;
  if them = me then return 'self'; end if;
  if public.hq_active_buddy(me) is not null then return 'you_have_buddy'; end if;
  if public.hq_active_buddy(them) is not null then return 'they_have_buddy'; end if;
  select * into mine from public.hq_buddies b where least(b.requester, b.recipient) = least(me, them) and greatest(b.requester, b.recipient) = greatest(me, them);
  if mine.id is not null then
    if mine.requester = me then return 'already_sent'; end if;
    update public.hq_buddies set status = 'active' where id = mine.id;
    delete from public.hq_buddies where status = 'pending' and (requester in (me, them) or recipient in (me, them));
    return 'linked';
  end if;
  -- One outgoing request at a time: a new one replaces the old.
  delete from public.hq_buddies where status = 'pending' and requester = me;
  insert into public.hq_buddies (requester, recipient) values (me, them);
  return 'sent';
end;
$$;

-- Accept or decline a request sent to you.
create or replace function public.hq_buddy_respond(p_id uuid, p_accept boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  req record;
begin
  select * into req from public.hq_buddies b where b.id = p_id and b.recipient = me and b.status = 'pending';
  if req.id is null then return 'not_found'; end if;
  if not coalesce(p_accept, false) then
    delete from public.hq_buddies where id = p_id;
    return 'declined';
  end if;
  if public.hq_active_buddy(me) is not null then return 'you_have_buddy'; end if;
  if public.hq_active_buddy(req.requester) is not null then return 'they_have_buddy'; end if;
  update public.hq_buddies set status = 'active' where id = p_id;
  delete from public.hq_buddies where status = 'pending' and (requester in (me, req.requester) or recipient in (me, req.requester));
  return 'linked';
end;
$$;

-- Cancel your request, or end your buddy link. Either side can.
create or replace function public.hq_buddy_remove(p_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.hq_buddies where id = p_id and (requester = auth.uid() or recipient = auth.uid());
$$;

-- One cheer a day to your buddy. Returns: ok | already | no_buddy
create or replace function public.hq_buddy_cheer(p_day date)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
  other uuid := public.hq_active_buddy(auth.uid());
  today date := (now() at time zone 'utc')::date;
begin
  if me is null or other is null then return 'no_buddy'; end if;
  if p_day is null or p_day < today - 2 or p_day > today + 2 then p_day := today; end if;
  insert into public.hq_buddy_cheers (from_user, to_user, day) values (me, other, p_day) on conflict do nothing;
  if not found then return 'already'; end if;
  return 'ok';
end;
$$;

revoke all on function public.hq_buddy_state(date), public.hq_buddy_publish(text, jsonb, date, boolean, integer), public.hq_buddy_request(text),
  public.hq_buddy_respond(uuid, boolean), public.hq_buddy_remove(uuid), public.hq_buddy_cheer(date) from public, anon;
grant execute on function public.hq_buddy_state(date), public.hq_buddy_publish(text, jsonb, date, boolean, integer), public.hq_buddy_request(text),
  public.hq_buddy_respond(uuid, boolean), public.hq_buddy_remove(uuid), public.hq_buddy_cheer(date) to authenticated;
