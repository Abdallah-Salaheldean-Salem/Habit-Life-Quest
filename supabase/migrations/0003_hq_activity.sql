-- Habit Quest: anonymous retention counts.
--
-- One row per player per day the app was opened. A "player" is a random ID made
-- on the device (not the account, not the name): nothing here says who anyone
-- is or what their habits are — only that the app was opened on a day and how
-- many quests were logged.
--
-- Writes go only through hq_track() (anyone may call it, with bounded inputs).
-- Reads go only through hq_retention(), which the public cannot call.

create table if not exists public.hq_activity (
  player uuid not null,
  day date not null,
  logs smallint not null default 0,
  signed_in boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (player, day)
);

alter table public.hq_activity enable row level security;
-- No policies on purpose: the table is closed to the public API.
revoke all on table public.hq_activity from anon, authenticated;

create or replace function public.hq_track(p_player uuid, p_day date, p_logs integer default 0, p_signed_in boolean default false)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  today date := (now() at time zone 'utc')::date;
begin
  -- The player's local day may be a day either side of UTC; anything further off is ignored.
  if p_player is null or p_day is null or p_day < today - 2 or p_day > today + 2 then
    return;
  end if;
  insert into public.hq_activity (player, day, logs, signed_in)
  values (p_player, p_day, least(greatest(coalesce(p_logs, 0), 0), 500), coalesce(p_signed_in, false))
  on conflict (player, day) do update
    set logs = greatest(public.hq_activity.logs, excluded.logs),
        signed_in = public.hq_activity.signed_in or excluded.signed_in,
        updated_at = now();
end;
$$;

revoke all on function public.hq_track(uuid, date, integer, boolean) from public;
grant execute on function public.hq_track(uuid, date, integer, boolean) to anon, authenticated;

-- Classic day-N retention by cohort (the day a player was first seen):
--   dN        = came back (opened the app) exactly N days after their first day
--   dN_logged = came back on day N and logged at least one quest
-- Each cell is "back/eligible (pct%)"; a cohort only counts toward dN once
-- day N is over. p_bucket: 'day' | 'week' | 'month' | 'all'.
create or replace function public.hq_retention(p_bucket text default 'week')
returns table (
  cohort date,
  players integer,
  d1 text,
  d7 text,
  d30 text,
  d1_logged text,
  d7_logged text,
  d30_logged text
)
language sql
stable
set search_path = ''
as $$
  with firsts as (
    select player, min(day) as first_day from public.hq_activity group by player
  ),
  per_player as (
    select
      f.player,
      case when p_bucket = 'all' then null else date_trunc(coalesce(nullif(p_bucket, ''), 'week'), f.first_day)::date end as cohort,
      f.first_day,
      exists (select 1 from public.hq_activity a where a.player = f.player and a.day = f.first_day + 1) as b1,
      exists (select 1 from public.hq_activity a where a.player = f.player and a.day = f.first_day + 7) as b7,
      exists (select 1 from public.hq_activity a where a.player = f.player and a.day = f.first_day + 30) as b30,
      exists (select 1 from public.hq_activity a where a.player = f.player and a.day = f.first_day + 1 and a.logs > 0) as l1,
      exists (select 1 from public.hq_activity a where a.player = f.player and a.day = f.first_day + 7 and a.logs > 0) as l7,
      exists (select 1 from public.hq_activity a where a.player = f.player and a.day = f.first_day + 30 and a.logs > 0) as l30
    from firsts f
  ),
  cell as (
    select
      cohort,
      count(*)::int as players,
      count(*) filter (where first_day + 1 < current_date) as e1,
      count(*) filter (where first_day + 7 < current_date) as e7,
      count(*) filter (where first_day + 30 < current_date) as e30,
      count(*) filter (where first_day + 1 < current_date and b1) as r1,
      count(*) filter (where first_day + 7 < current_date and b7) as r7,
      count(*) filter (where first_day + 30 < current_date and b30) as r30,
      count(*) filter (where first_day + 1 < current_date and l1) as g1,
      count(*) filter (where first_day + 7 < current_date and l7) as g7,
      count(*) filter (where first_day + 30 < current_date and l30) as g30
    from per_player
    group by cohort
  )
  select
    cohort,
    players,
    case when e1 = 0 then '—' else r1 || '/' || e1 || ' (' || round(100.0 * r1 / e1) || '%)' end,
    case when e7 = 0 then '—' else r7 || '/' || e7 || ' (' || round(100.0 * r7 / e7) || '%)' end,
    case when e30 = 0 then '—' else r30 || '/' || e30 || ' (' || round(100.0 * r30 / e30) || '%)' end,
    case when e1 = 0 then '—' else g1 || '/' || e1 || ' (' || round(100.0 * g1 / e1) || '%)' end,
    case when e7 = 0 then '—' else g7 || '/' || e7 || ' (' || round(100.0 * g7 / e7) || '%)' end,
    case when e30 = 0 then '—' else g30 || '/' || e30 || ' (' || round(100.0 * g30 / e30) || '%)' end
  from cell
  order by cohort desc nulls first;
$$;

revoke all on function public.hq_retention(text) from public, anon, authenticated;
