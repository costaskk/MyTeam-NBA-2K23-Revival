-- Head to Head: finds two players for one game of NBA 2K23 and keeps the result.
-- The game itself runs on one of the two PCs. This part only pairs the players, passes on Steam's invitation and counts wins.
-- Safe to run twice. Run it after 20261223_v14_profile.sql.
create table if not exists mtr_private.versus_queue (
  user_id uuid primary key references public.player_profiles(user_id) on delete cascade,
  team jsonb not null,
  code text unique check (code ~ '^[A-Z2-9]{6}$'),
  tz integer not null default 0 check (tz between -900 and 900),
  joined_at timestamptz not null default now(),
  seen_at timestamptz not null default now()
);
create table if not exists mtr_private.versus_matches (
  id uuid primary key default gen_random_uuid(),
  host uuid not null references public.player_profiles(user_id) on delete cascade,
  guest uuid not null references public.player_profiles(user_id) on delete cascade,
  host_team jsonb not null,
  guest_team jsonb not null,
  friendly boolean not null default false,
  state text not null default 'found' check (state in ('found','setup','playing','review','done','void')),
  host_ok boolean not null default false,
  guest_ok boolean not null default false,
  host_print text,
  guest_print text,
  invite text,
  host_pts integer check (host_pts between 0 and 250),
  guest_pts integer check (guest_pts between 0 and 250),
  box jsonb,
  why text,
  delta integer not null default 0,
  host_seen timestamptz not null default now(),
  guest_seen timestamptz not null default now(),
  host_closed boolean not null default false,
  guest_closed boolean not null default false,
  created_at timestamptz not null default now(),
  changed_at timestamptz not null default now(),
  check (host <> guest)
);
create index if not exists versus_by_host on mtr_private.versus_matches(host, created_at desc);
create index if not exists versus_by_guest on mtr_private.versus_matches(guest, created_at desc);
create table if not exists mtr_private.versus_records (
  user_id uuid primary key references public.player_profiles(user_id) on delete cascade,
  w integer not null default 0,
  l integer not null default 0,
  rating integer not null default 1000,
  streak integer not null default 0,
  quits integer not null default 0
);
alter table mtr_private.versus_queue enable row level security;
alter table mtr_private.versus_matches enable row level security;
alter table mtr_private.versus_records enable row level security;
revoke all on mtr_private.versus_queue, mtr_private.versus_matches, mtr_private.versus_records from public, anon, authenticated;

-- The lineup a player brings: five to thirteen different cards, all of them in the player's online collection.
create or replace function mtr_private.versus_team(p_user uuid, p_team jsonb)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  owned jsonb;
  n integer;
  txt constant text := '[^A-Za-z0-9 .&''-]';
begin
  if jsonb_typeof(p_team) is distinct from 'object' or jsonb_typeof(p_team->'cards') is distinct from 'array'
    or octet_length(p_team::text) > 2000 then raise exception 'versus_team_invalid' using errcode = '22023'; end if;
  n := jsonb_array_length(p_team->'cards');
  if n not between 5 and 13 or (select count(distinct x) from jsonb_array_elements_text(p_team->'cards') x where x ~ '^K[0-9]{1,9}$') <> n then
    raise exception 'versus_team_invalid' using errcode = '22023';
  end if;
  select save->'own' into owned from public.player_profiles where user_id = p_user;
  if exists (select 1 from jsonb_array_elements_text(p_team->'cards') x where coalesce((owned->>x)::integer, 0) < 1) then
    raise exception 'versus_card_not_owned' using errcode = '22023';
  end if;
  return jsonb_build_object(
    'cards', p_team->'cards',
    'name', left(btrim(regexp_replace(coalesce(p_team->>'name',''), txt, '', 'g')), 22),
    'city', left(btrim(regexp_replace(coalesce(p_team->>'city',''), txt, '', 'g')), 17),
    'abbr', left(regexp_replace(upper(coalesce(p_team->>'abbr','')), '[^A-Z0-9]', '', 'g'), 4),
    'seat', case when p_team->>'seat' ~ '^[0-9]{1,2}$' and (p_team->>'seat')::integer < 30 then (p_team->>'seat')::integer else 13 end,
    'logo', case when p_team->>'logo' ~ '^logo[a-z0-9_]{3,40}$' then p_team->>'logo' end,
    'uni', case when p_team->>'uni' ~ '^[0-9]{1,5}$' then (p_team->>'uni')::integer end,
    'arena', case when p_team->>'arena' ~ '^[0-9]{1,5}$' then (p_team->>'arena')::integer end
  );
end;
$$;
revoke all on function mtr_private.versus_team(uuid, jsonb) from public, anon, authenticated;

create or replace function mtr_private.versus_who(p_user uuid)
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('handle', p.handle, 'w', coalesce(r.w,0), 'l', coalesce(r.l,0), 'rating', coalesce(r.rating,1000),
    'streak', coalesce(r.streak,0), 'quits', coalesce(r.quits,0))
  from public.player_profiles p left join mtr_private.versus_records r using (user_id) where p.user_id = p_user;
$$;
revoke all on function mtr_private.versus_who(uuid) from public, anon, authenticated;

-- What one player may see: the own place in the queue, or the own match from the own side.
create or replace function mtr_private.versus_view(p_user uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  m mtr_private.versus_matches%rowtype;
  q mtr_private.versus_queue%rowtype;
  h boolean;
  o jsonb := jsonb_build_object('record', mtr_private.versus_who(p_user));
begin
  select * into m from mtr_private.versus_matches
    where (host = p_user and not host_closed) or (guest = p_user and not guest_closed)
    order by (state in ('done','void')), created_at desc limit 1;
  if found then
    h := m.host = p_user;
    return o || jsonb_build_object('match', jsonb_build_object(
      'id', m.id, 'state', m.state, 'friendly', m.friendly, 'host', h,
      'me', mtr_private.versus_who(p_user) || jsonb_build_object('team', case when h then m.host_team else m.guest_team end),
      'foe', mtr_private.versus_who(case when h then m.guest else m.host end) || jsonb_build_object('team', case when h then m.guest_team else m.host_team end),
      'ok', jsonb_build_array(case when h then m.host_ok else m.guest_ok end, case when h then m.guest_ok else m.host_ok end),
      'print', jsonb_build_array(case when h then m.host_print else m.guest_print end, case when h then m.guest_print else m.host_print end),
      'invite', m.invite, 'why', m.why, 'delta', m.delta, 'box', case when m.state in ('review','done') then m.box end,
      'pts', case when m.host_pts is null then null when h then jsonb_build_array(m.host_pts, m.guest_pts) else jsonb_build_array(m.guest_pts, m.host_pts) end,
      'away', floor(extract(epoch from now() - case when h then m.guest_seen else m.host_seen end)),
      'since', floor(extract(epoch from now() - m.changed_at))));
  end if;
  select * into q from mtr_private.versus_queue where user_id = p_user;
  if found then o := o || jsonb_build_object('queue', jsonb_build_object('code', q.code, 'since', floor(extract(epoch from now() - q.joined_at)))); end if;
  return o || jsonb_build_object('waiting', (select count(*) from mtr_private.versus_queue where code is null and user_id <> p_user and seen_at > now() - interval '100 seconds'));
end;
$$;
revoke all on function mtr_private.versus_view(uuid) from public, anon, authenticated;

create or replace function mtr_private.versus_start(p_first uuid, p_second uuid, p_friendly boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  insert into mtr_private.versus_matches(host, guest, host_team, guest_team, friendly)
    select a.user_id, b.user_id, a.team, b.team, p_friendly
    from mtr_private.versus_queue a, mtr_private.versus_queue b where a.user_id = p_first and b.user_id = p_second;
  delete from mtr_private.versus_queue where user_id in (p_first, p_second);
end;
$$;
revoke all on function mtr_private.versus_start(uuid, uuid, boolean) from public, anon, authenticated;

-- Pairs a waiting player. Nearby time zones come first, because Steam sends the picture from one PC to the other.
-- After 40 seconds anybody will do. Two players whose match just fell through are kept apart for five minutes.
create or replace function mtr_private.versus_pair(p_user uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  me mtr_private.versus_queue%rowtype;
  other uuid;
begin
  select * into me from mtr_private.versus_queue where user_id = p_user and code is null;
  if not found then return; end if;
  select q.user_id into other from mtr_private.versus_queue q
    cross join lateral (select abs(q.tz - me.tz) % 1440 as d) x
    where q.user_id <> p_user and q.code is null and q.seen_at > now() - interval '100 seconds'
      and (least(x.d, 1440 - x.d) <= 180 or least(q.joined_at, me.joined_at) < now() - interval '40 seconds')
      and not exists (select 1 from mtr_private.versus_matches m where m.state = 'void' and m.changed_at > now() - interval '5 minutes'
        and ((m.host = p_user and m.guest = q.user_id) or (m.guest = p_user and m.host = q.user_id)))
    order by least(x.d, 1440 - x.d) > 180, q.joined_at limit 1;
  if other is not null then perform mtr_private.versus_start(other, p_user, false); end if;
end;
$$;
revoke all on function mtr_private.versus_pair(uuid) from public, anon, authenticated;

-- Counts a finished match. Games between friends stay out of the rating.
create or replace function mtr_private.versus_settle(p_match uuid)
returns void language plpgsql security definer set search_path = '' as $$
declare
  m mtr_private.versus_matches%rowtype;
  win uuid;
  lose uuid;
  a integer;
  b integer;
  d integer := 0;
begin
  select * into m from mtr_private.versus_matches where id = p_match for update;
  if m.state <> 'review' then return; end if;
  if not m.friendly then
    if m.host_pts > m.guest_pts then win := m.host; lose := m.guest; else win := m.guest; lose := m.host; end if;
    insert into mtr_private.versus_records(user_id) values (win), (lose) on conflict do nothing;
    select rating into a from mtr_private.versus_records where user_id = win for update;
    select rating into b from mtr_private.versus_records where user_id = lose for update;
    d := greatest(1, round(32 * (1 - 1 / (1 + power(10::numeric, (b - a) / 400.0)))))::integer;
    update mtr_private.versus_records set w = w + 1, rating = rating + d, streak = greatest(streak, 0) + 1 where user_id = win;
    update mtr_private.versus_records set l = l + 1, rating = greatest(100, rating - d), streak = least(streak, 0) - 1 where user_id = lose;
  end if;
  update mtr_private.versus_matches set state = 'done', delta = d, changed_at = now() where id = p_match;
end;
$$;
revoke all on function mtr_private.versus_settle(uuid) from public, anon, authenticated;

-- One lock for all of this: every step is short, and two players can never be paired twice.
create or replace function mtr_private.versus_poll()
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  m mtr_private.versus_matches%rowtype;
begin
  if me is null then raise exception 'sign_in_required' using errcode = '28000'; end if;
  perform pg_advisory_xact_lock(2023, 1);
  update mtr_private.versus_queue set seen_at = now() where user_id = me;
  delete from mtr_private.versus_queue where seen_at < now() - interval '100 seconds';
  update mtr_private.versus_matches set host_seen = now() where host = me and state not in ('done','void');
  update mtr_private.versus_matches set guest_seen = now() where guest = me and state not in ('done','void');
  select * into m from mtr_private.versus_matches where me in (host, guest) and state not in ('done','void');
  if found then
    if m.state = 'found' and m.changed_at < now() - interval '2 minutes' then
      update mtr_private.versus_matches set state = 'void', why = 'no_answer', changed_at = now() where id = m.id;
    elsif m.state = 'setup' and m.changed_at < now() - interval '45 minutes' or m.state = 'playing' and m.changed_at < now() - interval '3 hours' then
      update mtr_private.versus_matches set state = 'void', why = 'timeout', changed_at = now() where id = m.id;
    elsif m.state = 'review' and m.changed_at < now() - interval '10 minutes' then
      perform mtr_private.versus_settle(m.id);
    end if;
  else
    perform mtr_private.versus_pair(me);
  end if;
  return mtr_private.versus_view(me);
end;
$$;

-- p_code: null for anybody, 'new' for a room with a code, or the code of a friend.
create or replace function mtr_private.versus_join(p_team jsonb, p_code text default null, p_tz integer default 0)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  t jsonb;
  c text := upper(btrim(coalesce(p_code,'')));
  room text;
  other uuid;
  abc constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
begin
  if me is null then raise exception 'sign_in_required' using errcode = '28000'; end if;
  perform pg_advisory_xact_lock(2023, 1);
  if exists (select 1 from mtr_private.versus_matches where me in (host, guest) and state not in ('done','void')) then return mtr_private.versus_view(me); end if;
  t := mtr_private.versus_team(me, p_team);
  update mtr_private.versus_matches set host_closed = true where host = me and not host_closed;
  update mtr_private.versus_matches set guest_closed = true where guest = me and not guest_closed;
  delete from mtr_private.versus_queue where user_id = me or seen_at < now() - interval '100 seconds';
  if c = 'NEW' then
    loop
      select string_agg(substr(abc, 1 + floor(random() * 32)::integer, 1), '') into room from generate_series(1, 6);
      exit when not exists (select 1 from mtr_private.versus_queue where code = room);
    end loop;
  elsif c <> '' then
    select user_id into other from mtr_private.versus_queue where code = c;
    if other is null then raise exception 'versus_code_unknown' using errcode = 'P0002'; end if;
  end if;
  insert into mtr_private.versus_queue(user_id, team, code, tz) values (me, t, room, greatest(-900, least(900, coalesce(p_tz, 0))));
  if other is not null then perform mtr_private.versus_start(other, me, true); elsif room is null then perform mtr_private.versus_pair(me); end if;
  return mtr_private.versus_view(me);
end;
$$;

create or replace function mtr_private.versus_act(p_action text, p_match uuid default null, p_data jsonb default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  m mtr_private.versus_matches%rowtype;
  h boolean;
  x integer;
  y integer;
begin
  if me is null then raise exception 'sign_in_required' using errcode = '28000'; end if;
  perform pg_advisory_xact_lock(2023, 1);
  if p_action = 'unqueue' then delete from mtr_private.versus_queue where user_id = me; return mtr_private.versus_view(me); end if;
  select * into m from mtr_private.versus_matches where id = p_match and me in (host, guest) for update;
  if not found then raise exception 'versus_no_match' using errcode = 'P0002'; end if;
  h := m.host = me;
  if p_action = 'close' then
    if m.state in ('done','void') then
      update mtr_private.versus_matches set host_closed = host_closed or h, guest_closed = guest_closed or not h where id = m.id;
    end if;
  elsif p_action = 'ready' and m.state = 'found' then
    update mtr_private.versus_matches set host_ok = host_ok or h, guest_ok = guest_ok or not h where id = m.id returning * into m;
    if m.host_ok and m.guest_ok then update mtr_private.versus_matches set state = 'setup', changed_at = now() where id = m.id; end if;
  elsif p_action = 'written' and m.state = 'setup' then
    if coalesce(p_data->>'print','') !~ '^[0-9a-f]{8,64}$' then raise exception 'versus_invalid' using errcode = '22023'; end if;
    update mtr_private.versus_matches set host_print = case when h then p_data->>'print' else host_print end,
      guest_print = case when h then guest_print else p_data->>'print' end where id = m.id;
  elsif p_action = 'swap' and m.state = 'setup' and h then
    update mtr_private.versus_matches set host = m.guest, guest = m.host, host_team = m.guest_team, guest_team = m.host_team,
      host_seen = m.guest_seen, guest_seen = m.host_seen, host_print = null, guest_print = null, invite = null, changed_at = now() where id = m.id;
  elsif p_action = 'invite' and m.state in ('setup','playing') and h then
    -- Only Steam's own invitations to Remote Play pass, never another link.
    if length(coalesce(p_data->>'url','')) > 400
      or coalesce(p_data->>'url','') !~* '^https://(s\.team|store\.steampowered\.com|steamcommunity\.com)/([a-z]+/){0,2}remoteplay[/?][A-Za-z0-9/?=&%._~:+-]+$' then
      raise exception 'versus_link_invalid' using errcode = '22023';
    end if;
    update mtr_private.versus_matches set invite = p_data->>'url' where id = m.id;
  elsif p_action = 'playing' and m.state = 'setup' and h then
    update mtr_private.versus_matches set state = 'playing', changed_at = now() where id = m.id;
  elsif p_action = 'score' and m.state in ('setup','playing') and h then
    if coalesce(p_data->>'me','') !~ '^[0-9]{1,3}$' or coalesce(p_data->>'foe','') !~ '^[0-9]{1,3}$' or octet_length(p_data::text) > 40000 then
      raise exception 'versus_invalid' using errcode = '22023';
    end if;
    x := (p_data->>'me')::integer; y := (p_data->>'foe')::integer;
    if x = y or greatest(x, y) > 250 then raise exception 'versus_invalid' using errcode = '22023'; end if;
    update mtr_private.versus_matches set state = 'review', host_pts = x, guest_pts = y, changed_at = now(),
      box = case when jsonb_typeof(p_data->'box') = 'array' then p_data->'box' end where id = m.id;
  elsif p_action = 'confirm' and m.state = 'review' and not h then
    perform mtr_private.versus_settle(m.id);
  elsif p_action = 'dispute' and m.state = 'review' and not h then
    update mtr_private.versus_matches set state = 'void', why = 'dispute', changed_at = now() where id = m.id;
  elsif p_action = 'leave' and m.state in ('found','setup','playing') then
    if m.state = 'playing' and not m.friendly then
      insert into mtr_private.versus_records(user_id, quits) values (me, 1) on conflict (user_id) do update set quits = mtr_private.versus_records.quits + 1;
    end if;
    update mtr_private.versus_matches set state = 'void', why = case when h then 'host_left' else 'guest_left' end, changed_at = now(),
      host_closed = h, guest_closed = not h where id = m.id;
  else
    raise exception 'versus_not_now' using errcode = '55000';
  end if;
  return mtr_private.versus_view(me);
end;
$$;

create or replace function mtr_private.versus_board()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sign_in_required' using errcode = '28000'; end if;
  return coalesce((select jsonb_agg(t) from (select p.handle, r.w, r.l, r.rating, r.user_id = auth.uid() as me
    from mtr_private.versus_records r join public.player_profiles p using (user_id) where r.w + r.l > 0
    order by r.rating desc, r.w desc, p.handle limit 20) t), '[]');
end;
$$;

revoke all on function mtr_private.versus_poll() from public, anon;
revoke all on function mtr_private.versus_join(jsonb, text, integer) from public, anon;
revoke all on function mtr_private.versus_act(text, uuid, jsonb) from public, anon;
revoke all on function mtr_private.versus_board() from public, anon;
grant execute on function mtr_private.versus_poll() to authenticated;
grant execute on function mtr_private.versus_join(jsonb, text, integer) to authenticated;
grant execute on function mtr_private.versus_act(text, uuid, jsonb) to authenticated;
grant execute on function mtr_private.versus_board() to authenticated;

create or replace function public.versus_poll() returns jsonb language sql security invoker set search_path = '' as $$ select mtr_private.versus_poll(); $$;
create or replace function public.versus_join(p_team jsonb, p_code text default null, p_tz integer default 0)
returns jsonb language sql security invoker set search_path = '' as $$ select mtr_private.versus_join(p_team, p_code, p_tz); $$;
create or replace function public.versus_act(p_action text, p_match uuid default null, p_data jsonb default null)
returns jsonb language sql security invoker set search_path = '' as $$ select mtr_private.versus_act(p_action, p_match, p_data); $$;
create or replace function public.versus_board() returns jsonb language sql security invoker set search_path = '' as $$ select mtr_private.versus_board(); $$;
revoke all on function public.versus_poll() from public, anon;
revoke all on function public.versus_join(jsonb, text, integer) from public, anon;
revoke all on function public.versus_act(text, uuid, jsonb) from public, anon;
revoke all on function public.versus_board() from public, anon;
grant execute on function public.versus_poll() to authenticated;
grant execute on function public.versus_join(jsonb, text, integer) to authenticated;
grant execute on function public.versus_act(text, uuid, jsonb) to authenticated;
grant execute on function public.versus_board() to authenticated;
