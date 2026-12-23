-- v1.4.0: the online profile takes what a player earns and opens in the app, and knows the
-- Domination goals by division, conference and tier. Run after 20261222_reward_claims.sql.
--
-- Until now wallet and collection were frozen after the first upload, except for auctions, quick
-- sales and reward claims. The app now sends `econ`: what changed on the device since its last sync.
--   {"id": "<unique per sync>", "mt": <change>, "own": {"<card id>": <change>}}
-- An older app sends no `econ` and is treated as before.
insert into mtr_private.archive_rules(card_id,rule) values
('K2361312','{"group":"Domination","kind":"domSet","goal":5,"tier":0,"teams":[0,4,12,16,21]}'),
('K2361313','{"group":"Domination","kind":"domSet","goal":5,"tier":0,"teams":[1,2,3,18,20]}'),
('K2361314','{"group":"Domination","kind":"domSet","goal":5,"tier":0,"teams":[7,8,9,14,29]}'),
('K2361315','{"group":"Domination","kind":"domSet","goal":5,"tier":0,"teams":[10,17,25,26,27]}'),
('K2361316','{"group":"Domination","kind":"domSet","goal":5,"tier":0,"teams":[5,11,13,24,28]}'),
('K2361317','{"group":"Domination","kind":"domSet","goal":5,"tier":0,"teams":[6,15,19,22,23]}'),
('K2361162','{"group":"Domination","kind":"domSet","goal":15,"tier":0,"teams":[0,1,2,3,4,7,8,9,12,14,16,18,20,21,29]}'),
('K2361161','{"group":"Domination","kind":"domSet","goal":15,"tier":0,"teams":[5,6,10,11,13,15,17,19,22,23,24,25,26,27,28]}'),
('K2361160','{"group":"Domination","kind":"domSet","goal":30,"tier":0,"teams":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29]}'),
('K2361159','{"group":"Domination","kind":"domSet","goal":30,"tier":1,"teams":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29]}'),
('K2361158','{"group":"Domination","kind":"domSet","goal":30,"tier":2,"teams":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29]}')
on conflict(card_id) do update set rule=excluded.rule;

-- What a profile took in today. Offline progress cannot be proven, so it is limited per day;
-- the app keeps the rest and offers it again.
create table if not exists mtr_private.progress_meter(
  user_id uuid not null references public.player_profiles(user_id) on delete cascade,
  day date not null default current_date,
  mt bigint not null default 0,
  cards integer not null default 0,
  primary key(user_id,day)
);
revoke all on mtr_private.progress_meter from public,anon,authenticated;

create or replace function mtr_private.credit_archive(previous jsonb, incoming jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  owned jsonb := coalesce(previous->'own','{}');
  a jsonb := coalesce(incoming->'archive',previous->'archive');
  done jsonb := coalesce(previous#>'{archive,claimed}','{}');
  bonus jsonb := coalesce(previous#>'{archive,bonus}','{}');
  pending jsonb;
  p jsonb;
  card text;
  r jsonb;
  k text;
  n integer;
  ok boolean;
  opt text := previous#>>'{archive,endChoice}';
  output jsonb;
begin
  output := (incoming - 'mt' - 'own') || jsonb_build_object('mt',coalesce(previous->'mt','0'::jsonb),'own',owned);
  if a is null then return output; end if;
  if jsonb_typeof(a)<>'object' or jsonb_typeof(coalesce(a->'claimed','{}'))<>'object' then
    raise exception 'invalid_archive';
  end if;
  p:=coalesce(a->'progress','{}');
  pending:=coalesce(a->'claimed','{}') - array(select jsonb_object_keys(done));
  for card,r in select card_id,rule from mtr_private.archive_rules where card_id in (select jsonb_object_keys(pending)) loop
    if coalesce((incoming->'own'->>card)::integer,0)<1 then continue; end if;
    k:=r->>'kind';
    n:=(r->>'goal')::integer;
    ok:=case k
      when 'collect' then
        not exists(select 1 from jsonb_array_elements_text(r->'ids') as req(id)
          where coalesce((incoming->'own'->>req.id)::integer,0)<1)
        and case when r?'rematch' then (p->>card)::int>=1
                 when r?'team' then (incoming->'dom'->>(r->>'team'))::int>=1 else true end
      when 'xp' then (a->'xp'->>(r->>'season'))::int>=n
      when 'join' then a->>'season'=r->>'season'
      when 'seasonWin' then (p->>('season'||(r->>'season')||(r->>'mode')))::int>=n
      when 'moments' then not exists(select 1 from jsonb_object_keys(r->'stats') as st(stat)
        where coalesce((p->>(card||stat))::int,0)<1)
      when 'domTeam' then (incoming->'dom'->>(r->>'team'))::int>=1
      when 'domSet' then not exists(select 1 from jsonb_array_elements_text(r->'teams') as t(team)
        where coalesce((incoming->'dom'->>((r->>'tier')::int*100+t.team::int)::text)::int,0)<1)
      when 'stars' then (select sum(value::int) from jsonb_each_text(incoming->'dom'))>=n
      when 'count' then (select count(*) from jsonb_each_text(incoming->'own') where value::int>0)>=n
      when 'wave' then (p->>card)::int>=5
      when 'bracket' then (p->>card)::int>=1
      when 'cross' then (p->>card)::int>=1
      when 'tokens' then (incoming->>'tok')::integer>=0
      when 'asc' then incoming->'asc'->'won' ? card
      when 'vault' then (incoming->'vault'->>'n')::int>0
      when 'takeover' then (p->>card)::int>=1 or (incoming->'rings'->>'n')::int>0 or (incoming->'n'->>'limw')::int>0
      else coalesce((p->>k)::int,(incoming->'n'->>k)::int,0)>=n
        or (k='play' and not coalesce((previous->>'started')::boolean,false))
        or (k='evw' and (incoming->'n'->>'limw')::int>0 and r->>'group'='Bracket Busters')
        or (k='unlw' and (incoming->'unl'->>'p')::int>=6000)
    end;
    if ok is true then
      if coalesce((owned->>card)::int,0)=0 then owned:=jsonb_set(owned,array[card],'1');end if;
      done:=jsonb_set(done,array[card],'1');
    end if;
  end loop;
  foreach card in array array['K2362904','K2363085','K2362919','K2362937'] loop
    if bonus?card or coalesce(a->'bonus'->>card,'0')<>'1' then continue;end if;
    if card='K2362904' then
      if not (owned?'K2361156') or coalesce((p->>'bird4')::int,0)<3 or coalesce((p->>'birdTT')::int,0)<21
        or coalesce((p->>'birdUNL')::int,0)<10 then continue;end if;
    else
      if opt is not null or (a->>'endChoice') is distinct from card or exists(
        select 1 from mtr_private.archive_rules where rule->>'group'='All-Time' and not (owned?card_id)
      ) then continue;end if;
      opt:=card;
    end if;
    bonus:=jsonb_set(bonus,array[card],'1');
    owned:=jsonb_set(owned,array[card],to_jsonb(coalesce((owned->>card)::int,0)+1));
  end loop;
  a:=(a-'endChoice')||jsonb_build_object('claimed',done);
  if bonus<>'{}'::jsonb or a?'bonus' then a:=jsonb_set(a,'{bonus}',bonus);end if;
  if opt is not null then a:=jsonb_set(a,'{endChoice}',to_jsonb(opt));end if;
  return output || jsonb_build_object('archive',a,'own',owned);
end;
$$;
revoke all on function mtr_private.credit_archive(jsonb,jsonb) from public,anon,authenticated;

-- Applies one `econ` to the stored save. Reward cards are never taken from here: they only come through credit_archive.
create or replace function mtr_private.apply_econ(p_user uuid, previous jsonb, econ jsonb)
returns jsonb language plpgsql security invoker set search_path='' as $$
declare
  c_mt constant bigint := 2500000;
  c_cards constant integer := 1500;
  owned jsonb := coalesce(previous->'own','{}');
  mt numeric := coalesce((previous->>'mt')::numeric,0);
  meter mtr_private.progress_meter%rowtype;
  d_mt bigint;
  card text;
  d integer;
  have integer;
  room integer;
begin
  if econ is null then return previous; end if;
  if jsonb_typeof(econ)<>'object' or jsonb_typeof(coalesce(econ->'own','{}'))<>'object'
    or coalesce(econ->>'id','') !~ '^[A-Za-z0-9._-]{6,80}$' then
    raise exception 'invalid_econ' using errcode='22023';
  end if;
  if previous->>'econId'=econ->>'id' then return previous; end if;
  insert into mtr_private.progress_meter(user_id) values(p_user) on conflict do nothing;
  select * into meter from mtr_private.progress_meter where user_id=p_user and day=current_date for update;
  d_mt := round(coalesce((econ->>'mt')::numeric,0));
  if d_mt>0 then
    d_mt := least(d_mt,greatest(0,c_mt-meter.mt),greatest(0,1000000000-mt)::bigint);
    meter.mt := meter.mt+d_mt;
  end if;
  mt := greatest(0,mt+d_mt);
  room := greatest(0,c_cards-meter.cards);
  for card,d in select key,value::integer from jsonb_each_text(coalesce(econ->'own','{}')) order by key loop
    have := coalesce((owned->>card)::integer,0);
    if d>0 then
      if exists(select 1 from mtr_private.archive_rules where card_id=card)
        or not exists(select 1 from public.market_card_values where card_id=card) then continue; end if;
      d := least(d,room,greatest(0,99-have));
      if d<1 then continue; end if;
      room := room-d; meter.cards := meter.cards+d;
    end if;
    if have+d<1 then owned := owned-card; else owned := jsonb_set(owned,array[card],to_jsonb(have+d),true); end if;
  end loop;
  update mtr_private.progress_meter set mt=meter.mt,cards=meter.cards where user_id=p_user and day=current_date;
  return previous||jsonb_build_object('own',owned,'mt',mt,'econId',econ->>'id');
end;
$$;
revoke all on function mtr_private.apply_econ(uuid,jsonb,jsonb) from public,anon,authenticated;

create or replace function mtr_private.save_player_progress(
  p_save jsonb,
  p_expected_revision integer,
  p_import_local boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.player_profiles%rowtype;
  v_save jsonb;
begin
  if auth.uid() is null then raise exception 'sign_in_required' using errcode = '28000'; end if;
  if p_expected_revision is null then raise exception 'expected_revision_required' using errcode = '22023'; end if;
  if p_save is null or jsonb_typeof(p_save) <> 'object' or octet_length(p_save::text) > 1000000 then
    raise exception 'invalid_save' using errcode = '22023';
  end if;
  if coalesce((p_save ->> 'mt')::numeric, -1) < 0 or coalesce((p_save ->> 'mt')::numeric, 1000000001) > 1000000000 then
    raise exception 'invalid_mt_balance' using errcode = '22023';
  end if;
  if jsonb_typeof(p_save -> 'own') is distinct from 'object' then raise exception 'invalid_collection' using errcode = '22023'; end if;
  select * into v_profile from public.player_profiles where user_id = auth.uid() for update;
  if not found then raise exception 'profile_missing' using errcode = 'P0002'; end if;
  if v_profile.revision <> p_expected_revision then raise exception 'save_conflict' using errcode = '40001'; end if;

  if v_profile.save is null then
    v_save := p_save - 'econ';
  else
    v_save := mtr_private.apply_econ(auth.uid(),v_profile.save,p_save->'econ');
    v_save := (mtr_private.credit_archive(v_save,p_save - 'econ' - 'econId')
      || case when v_save ? 'econId' then jsonb_build_object('econId',v_save->'econId') else '{}'::jsonb end);
  end if;
  update public.player_profiles
    set save = v_save, revision = revision + 1, updated_at = now()
    where user_id = auth.uid();
  return jsonb_build_object('save', v_save, 'revision', v_profile.revision + 1);
end;
$$;

-- The player's own card library (pictures and scanned sheets). The earlier version called jsonb_object_length,
-- which Postgres does not have, so every upload failed.
create or replace function mtr_private.save_my_card_data(p_data jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sign_in_required' using errcode = '28000'; end if;
  if jsonb_typeof(p_data) is distinct from 'object'
    or jsonb_typeof(p_data->'art') is distinct from 'object'
    or jsonb_typeof(p_data->'st') is distinct from 'object'
    or octet_length(p_data::text) > 3000000 then
    raise exception 'card_cache_invalid' using errcode = '22023';
  end if;
  if (select count(*) from jsonb_object_keys(p_data->'art')) > 5000
    or (select count(*) from jsonb_object_keys(p_data->'st')) > 5000 then
    raise exception 'card_cache_invalid' using errcode = '22023';
  end if;
  insert into public.player_card_data(user_id,data,updated_at)
    values(auth.uid(),p_data,now())
    on conflict(user_id) do update set data=excluded.data,updated_at=now();
  return jsonb_build_object('ok',true);
end;
$$;
revoke all on function mtr_private.save_my_card_data(jsonb) from public,anon;
grant execute on function mtr_private.save_my_card_data(jsonb) to authenticated;

do $check$
declare
  a jsonb := '{"mt":100,"own":{},"started":true}';
  b jsonb := '{"mt":100,"own":{"K2361312":1,"K2361313":1},"dom":{"0":1,"4":2,"12":1,"16":3,"21":1,"1":3},"archive":{"claimed":{"K2361312":1,"K2361313":1}}}';
begin
  if (mtr_private.credit_archive(a,b)->'own') is distinct from '{"K2361312":1}'::jsonb then raise exception 'division reward validation failed'; end if;
end $check$;
