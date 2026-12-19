-- Timed, bid-driven MyTEAM auctions with Buy Now and MT escrow.
-- Uses 2K23's 4/12/24 hour durations, minimum 500 MT bids, proxy bids,
-- immediate outbid refunds, and the 10% sale fee already used by Revival.

alter table public.market_listings
  add column if not exists starting_bid_mt bigint not null default 500,
  add column if not exists buy_now_mt bigint,
  add column if not exists current_bid_mt bigint not null default 500,
  add column if not exists high_bidder_id uuid references public.player_profiles(user_id),
  add column if not exists bid_count integer not null default 0;

-- Existing fixed-price listings remain buy-now listings after the upgrade.
update public.market_listings
set starting_bid_mt = least(price_mt,100000),
    buy_now_mt = case when price_mt <= 100000 then price_mt else null end,
    current_bid_mt = least(price_mt,100000)
where bid_count = 0 and high_bidder_id is null and starting_bid_mt = 500;

alter table public.market_listings drop constraint if exists market_listings_status_check;
alter table public.market_listings add constraint market_listings_status_check
  check (status in ('active','sold','cancelled','ended'));
alter table public.market_listings drop constraint if exists market_listings_starting_bid_mt_check;
alter table public.market_listings add constraint market_listings_starting_bid_mt_check
  check (starting_bid_mt between 500 and 100000);
alter table public.market_listings drop constraint if exists market_listings_buy_now_mt_check;
alter table public.market_listings add constraint market_listings_buy_now_mt_check
  check (buy_now_mt is null or buy_now_mt between starting_bid_mt and 100000);
alter table public.market_listings drop constraint if exists market_listings_current_bid_mt_check;
alter table public.market_listings add constraint market_listings_current_bid_mt_check
  check (current_bid_mt between starting_bid_mt and 1000000000);

create index if not exists market_active_by_bid
  on public.market_listings(current_bid_mt, ends_at) where status = 'active';

-- Bid ceilings are private. Public listing rows expose only the current auction price.
create table if not exists mtr_private.market_bid_caps (
  listing_id uuid not null references public.market_listings(id) on delete cascade,
  bidder_id uuid not null references public.player_profiles(user_id) on delete cascade,
  max_bid_mt bigint not null check (max_bid_mt between 500 and 1000000000),
  updated_at timestamptz not null default now(),
  primary key (listing_id, bidder_id)
);
alter table mtr_private.market_bid_caps enable row level security;
revoke all on mtr_private.market_bid_caps from public, anon, authenticated;
drop policy if exists market_bid_caps_no_direct_access on mtr_private.market_bid_caps;
create policy market_bid_caps_no_direct_access on mtr_private.market_bid_caps
  for all to public using (false) with check (false);

create or replace function mtr_private.market_bid_step(p_amount bigint)
returns bigint language sql immutable set search_path = ''
as $$ select 50::bigint; $$;

create or replace function mtr_private.create_market_auction(
  p_card_id text,
  p_starting_bid_mt bigint,
  p_buy_now_mt bigint,
  p_duration_hours integer,
  p_expected_revision integer
)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_profile public.player_profiles%rowtype;
  v_own jsonb;
  v_save jsonb;
  v_qty integer;
  v_listing public.market_listings%rowtype;
begin
  if auth.uid() is null then raise exception 'sign_in_required' using errcode = '28000'; end if;
  if p_expected_revision is null then raise exception 'expected_revision_required' using errcode = '22023'; end if;
  if p_card_id !~ '^K[0-9]{1,9}$' then raise exception 'invalid_card' using errcode = '22023'; end if;
  if p_starting_bid_mt not between 500 and 100000 then raise exception 'starting_bid_out_of_range' using errcode = '22023'; end if;
  if p_buy_now_mt is not null and (p_buy_now_mt < p_starting_bid_mt or p_buy_now_mt > 100000) then raise exception 'buy_now_out_of_range' using errcode = '22023'; end if;
  if p_duration_hours not in (4,12,24) then raise exception 'duration_out_of_range' using errcode = '22023'; end if;
  select * into v_profile from public.player_profiles where user_id = auth.uid() for update;
  if not found or v_profile.save is null then raise exception 'import_progress_first' using errcode = '55000'; end if;
  if v_profile.revision <> p_expected_revision then raise exception 'save_conflict' using errcode = '40001'; end if;
  v_own := coalesce(v_profile.save -> 'own', '{}'::jsonb);
  v_qty := coalesce((v_own ->> p_card_id)::integer, 0);
  if v_qty < 1 then raise exception 'card_not_owned' using errcode = '42501'; end if;
  if v_qty = 1 then v_own := v_own - p_card_id;
  else v_own := jsonb_set(v_own, array[p_card_id], to_jsonb(v_qty - 1), true); end if;
  v_save := jsonb_set(v_profile.save, '{own}', v_own, true);
  update public.player_profiles set save = v_save, revision = revision + 1, updated_at = now() where user_id = auth.uid();
  insert into public.market_listings(seller_id, seller_handle, card_id, price_mt, starting_bid_mt, buy_now_mt, current_bid_mt, ends_at)
  values (auth.uid(), v_profile.handle, p_card_id, coalesce(p_buy_now_mt,p_starting_bid_mt), p_starting_bid_mt, p_buy_now_mt, p_starting_bid_mt, now() + make_interval(hours => p_duration_hours))
  returning * into v_listing;
  return jsonb_build_object('listing', to_jsonb(v_listing), 'save', v_save, 'revision', v_profile.revision + 1);
end;
$$;

create or replace function mtr_private.place_market_bid(p_listing_id uuid, p_max_bid_mt bigint)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_listing public.market_listings%rowtype;
  v_profile public.player_profiles%rowtype;
  v_old_leader public.player_profiles%rowtype;
  v_old_cap bigint;
  v_top_id uuid;
  v_top_cap bigint;
  v_second_cap bigint;
  v_price bigint;
  v_old_save jsonb;
  v_save jsonb;
  v_own_cap bigint;
  v_available_mt numeric;
begin
  if v_user is null then raise exception 'sign_in_required' using errcode = '28000'; end if;
  if p_max_bid_mt not between 500 and 1000000000 then raise exception 'bid_out_of_range' using errcode = '22023'; end if;
  select * into v_listing from public.market_listings where id = p_listing_id for update;
  if not found or v_listing.status <> 'active' or v_listing.ends_at <= now() then raise exception 'auction_ended' using errcode = '55000'; end if;
  if v_listing.seller_id = v_user then raise exception 'cannot_bid_on_own_listing' using errcode = '22023'; end if;

  -- Stable profile lock ordering keeps concurrent bids from deadlocking.
  perform user_id from public.player_profiles where user_id in (v_user, v_listing.seller_id, v_listing.high_bidder_id) order by user_id for update;
  select * into v_profile from public.player_profiles where user_id = v_user;
  if v_profile.save is null then raise exception 'profile_not_imported' using errcode = '55000'; end if;
  select max_bid_mt into v_own_cap from mtr_private.market_bid_caps where listing_id = p_listing_id and bidder_id = v_user for update;
  if v_listing.buy_now_mt is not null and p_max_bid_mt > v_listing.buy_now_mt then raise exception 'bid_exceeds_buy_now' using errcode = '22023'; end if;
  v_available_mt := (v_profile.save->>'mt')::numeric;
  if v_listing.high_bidder_id=v_user then v_available_mt := v_available_mt + coalesce(v_own_cap,0); end if;
  if v_available_mt < p_max_bid_mt then
    raise exception 'not_enough_mt_for_max_bid' using errcode = '22023';
  end if;
  if v_own_cap is not null and p_max_bid_mt <= v_own_cap then raise exception 'bid_must_exceed_your_previous_maximum' using errcode = '22023'; end if;
  if v_listing.high_bidder_id is null and p_max_bid_mt < v_listing.starting_bid_mt then raise exception 'bid_below_starting_bid' using errcode = '22023'; end if;
  if v_listing.high_bidder_id is not null and v_listing.high_bidder_id <> v_user and p_max_bid_mt < v_listing.current_bid_mt + mtr_private.market_bid_step(v_listing.current_bid_mt) then
    raise exception 'bid_too_low' using errcode = '22023';
  end if;

  insert into mtr_private.market_bid_caps(listing_id,bidder_id,max_bid_mt)
  values (p_listing_id,v_user,p_max_bid_mt)
  on conflict (listing_id,bidder_id) do update set max_bid_mt=excluded.max_bid_mt,updated_at=now();

  select bidder_id,max_bid_mt into v_top_id,v_top_cap
    from mtr_private.market_bid_caps where listing_id=p_listing_id
    order by max_bid_mt desc, case when bidder_id=v_listing.high_bidder_id then 0 else 1 end, updated_at asc, bidder_id asc limit 1;
  select max(max_bid_mt) into v_second_cap from mtr_private.market_bid_caps where listing_id=p_listing_id and bidder_id<>v_top_id;

  if v_top_id is distinct from v_listing.high_bidder_id then
    -- Release the prior leader's full escrow and reserve the new leader's ceiling.
    if v_listing.high_bidder_id is not null then
      select * into v_old_leader from public.player_profiles where user_id=v_listing.high_bidder_id;
      v_old_cap := (select max_bid_mt from mtr_private.market_bid_caps where listing_id=p_listing_id and bidder_id=v_listing.high_bidder_id);
      v_old_save := jsonb_set(v_old_leader.save,'{mt}',to_jsonb((v_old_leader.save->>'mt')::numeric+v_old_cap),true);
      update public.player_profiles set save=v_old_save,revision=revision+1,updated_at=now() where user_id=v_listing.high_bidder_id;
    end if;
    if (v_profile.save->>'mt')::numeric < p_max_bid_mt then raise exception 'not_enough_mt_for_max_bid' using errcode='22023'; end if;
    v_save := jsonb_set(v_profile.save,'{mt}',to_jsonb((v_profile.save->>'mt')::numeric-p_max_bid_mt),true);
    update public.player_profiles set save=v_save,revision=revision+1,updated_at=now() where user_id=v_user;
  elsif p_max_bid_mt > coalesce(v_own_cap,0) then
    if (v_profile.save->>'mt')::numeric < p_max_bid_mt-coalesce(v_own_cap,0) then raise exception 'not_enough_mt_for_max_bid' using errcode='22023'; end if;
    v_save := jsonb_set(v_profile.save,'{mt}',to_jsonb((v_profile.save->>'mt')::numeric-(p_max_bid_mt-coalesce(v_own_cap,0))),true);
    update public.player_profiles set save=v_save,revision=revision+1,updated_at=now() where user_id=v_user;
  else
    v_save := v_profile.save;
  end if;

  v_price := case when v_second_cap is null then v_listing.starting_bid_mt else least(v_top_cap,greatest(v_listing.starting_bid_mt,v_second_cap+mtr_private.market_bid_step(v_second_cap))) end;
  update public.market_listings set current_bid_mt=v_price,high_bidder_id=v_top_id,bid_count=bid_count+1 where id=p_listing_id;
  return jsonb_build_object('save',v_save,'revision',(select revision from public.player_profiles where user_id=v_user),'current_bid_mt',v_price,'is_high_bidder',v_top_id=v_user,'your_max_bid_mt',case when v_top_id=v_user then v_top_cap else p_max_bid_mt end);
end;
$$;

create or replace function mtr_private.buy_market_auction(p_listing_id uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_buyer uuid := auth.uid();
  v_listing public.market_listings%rowtype;
  v_buyer_profile public.player_profiles%rowtype;
  v_seller public.player_profiles%rowtype;
  v_bidder public.player_profiles%rowtype;
  v_buyer_save jsonb;
  v_seller_save jsonb;
  v_own jsonb;
  v_qty integer;
  v_cap bigint;
  v_available numeric;
  v_price bigint;
  v_net bigint;
begin
  if v_buyer is null then raise exception 'sign_in_required' using errcode='28000'; end if;
  select * into v_listing from public.market_listings where id=p_listing_id for update;
  if not found or v_listing.status<>'active' or v_listing.ends_at<=now() then raise exception 'auction_ended' using errcode='55000'; end if;
  if v_listing.buy_now_mt is null then raise exception 'buy_now_unavailable' using errcode='22023'; end if;
  if v_buyer=v_listing.seller_id then raise exception 'cannot_buy_own_listing' using errcode='22023'; end if;
  perform user_id from public.player_profiles where user_id in (v_buyer,v_listing.seller_id,v_listing.high_bidder_id) order by user_id for update;
  select * into v_buyer_profile from public.player_profiles where user_id=v_buyer;
  select * into v_seller from public.player_profiles where user_id=v_listing.seller_id;
  if v_buyer_profile.save is null or v_seller.save is null then raise exception 'profile_not_imported' using errcode='55000'; end if;
  v_price:=v_listing.buy_now_mt;
  v_available:=(v_buyer_profile.save->>'mt')::numeric;
  if v_listing.high_bidder_id=v_buyer then
    select max_bid_mt into v_cap from mtr_private.market_bid_caps where listing_id=p_listing_id and bidder_id=v_buyer;
    v_available:=v_available+coalesce(v_cap,0);
  end if;
  if v_available<v_price then raise exception 'not_enough_mt' using errcode='22023'; end if;
  if v_listing.high_bidder_id is not null then
    select max_bid_mt into v_cap from mtr_private.market_bid_caps where listing_id=p_listing_id and bidder_id=v_listing.high_bidder_id;
    select * into v_bidder from public.player_profiles where user_id=v_listing.high_bidder_id;
    if v_listing.high_bidder_id=v_buyer then
      -- The winner's existing bid is already escrowed; release it before the buy-now charge.
      v_buyer_profile.save:=jsonb_set(v_buyer_profile.save,'{mt}',to_jsonb((v_buyer_profile.save->>'mt')::numeric+coalesce(v_cap,0)),true);
      update public.player_profiles set save=v_buyer_profile.save,revision=revision+1,updated_at=now() where user_id=v_buyer;
      select * into v_buyer_profile from public.player_profiles where user_id=v_buyer;
    else
      update public.player_profiles set save=jsonb_set(save,'{mt}',to_jsonb((save->>'mt')::numeric+coalesce(v_cap,0)),true),revision=revision+1,updated_at=now() where user_id=v_listing.high_bidder_id;
    end if;
  end if;
  v_own:=coalesce(v_buyer_profile.save->'own','{}'::jsonb); v_qty:=coalesce((v_own->>v_listing.card_id)::integer,0);
  v_own:=jsonb_set(v_own,array[v_listing.card_id],to_jsonb(v_qty+1),true);
  v_buyer_save:=jsonb_set(v_buyer_profile.save,'{own}',v_own,true);
  v_buyer_save:=jsonb_set(v_buyer_save,'{mt}',to_jsonb((v_buyer_profile.save->>'mt')::numeric-v_price),true);
  v_net:=floor(v_price*0.90);
  if (v_seller.save->>'mt')::numeric+v_net>1000000000 then raise exception 'seller_wallet_limit' using errcode='22023'; end if;
  v_seller_save:=jsonb_set(v_seller.save,'{mt}',to_jsonb((v_seller.save->>'mt')::numeric+v_net),true);
  update public.player_profiles set save=v_buyer_save,revision=revision+1,updated_at=now() where user_id=v_buyer;
  update public.player_profiles set save=v_seller_save,revision=revision+1,updated_at=now() where user_id=v_listing.seller_id;
  update public.market_listings set status='sold',sold_to=v_buyer,sold_at=now() where id=p_listing_id;
  return jsonb_build_object('save',v_buyer_save,'revision',(select revision from public.player_profiles where user_id=v_buyer),'seller_net_mt',v_net,'sale_price_mt',v_price);
end;
$$;

create or replace function mtr_private.cancel_market_auction(p_listing_id uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  v_profile public.player_profiles%rowtype; v_listing public.market_listings%rowtype; v_save jsonb; v_own jsonb; v_qty integer;
begin
  if auth.uid() is null then raise exception 'sign_in_required' using errcode='28000'; end if;
  select * into v_profile from public.player_profiles where user_id=auth.uid() for update;
  select * into v_listing from public.market_listings where id=p_listing_id and seller_id=auth.uid() for update;
  if not found or v_listing.status<>'active' then raise exception 'listing_unavailable' using errcode='55000'; end if;
  if v_listing.high_bidder_id is not null then raise exception 'cannot_cancel_after_bids' using errcode='55000'; end if;
  v_own:=coalesce(v_profile.save->'own','{}'::jsonb); v_qty:=coalesce((v_own->>v_listing.card_id)::integer,0);
  v_own:=jsonb_set(v_own,array[v_listing.card_id],to_jsonb(v_qty+1),true); v_save:=jsonb_set(v_profile.save,'{own}',v_own,true);
  update public.player_profiles set save=v_save,revision=revision+1,updated_at=now() where user_id=auth.uid();
  update public.market_listings set status='cancelled' where id=p_listing_id;
  return jsonb_build_object('save',v_save,'revision',v_profile.revision+1);
end;
$$;

create or replace function mtr_private.settle_due_market_auctions()
returns integer language plpgsql security definer set search_path = ''
as $$
declare
  v_listing public.market_listings%rowtype; v_seller public.player_profiles%rowtype; v_winner public.player_profiles%rowtype;
  v_bidder uuid; v_cap bigint; v_top_cap bigint; v_second bigint; v_sale bigint; v_net bigint;
  v_seller_save jsonb; v_winner_save jsonb; v_own jsonb; v_qty integer; v_count integer:=0;
begin
  for v_listing in select * from public.market_listings where status='active' and ends_at<=now() order by ends_at for update skip locked loop
    select bidder_id,max_bid_mt into v_bidder,v_top_cap from mtr_private.market_bid_caps where listing_id=v_listing.id order by max_bid_mt desc,case when bidder_id=v_listing.high_bidder_id then 0 else 1 end,updated_at asc,bidder_id asc limit 1;
    if v_bidder is null then
      select * into v_seller from public.player_profiles where user_id=v_listing.seller_id for update;
      v_own:=coalesce(v_seller.save->'own','{}'::jsonb); v_qty:=coalesce((v_own->>v_listing.card_id)::integer,0);
      v_own:=jsonb_set(v_own,array[v_listing.card_id],to_jsonb(v_qty+1),true);
      update public.player_profiles set save=jsonb_set(v_seller.save,'{own}',v_own,true),revision=revision+1,updated_at=now() where user_id=v_listing.seller_id;
      update public.market_listings set status='ended' where id=v_listing.id;
    else
      perform user_id from public.player_profiles where user_id in (v_listing.seller_id,v_bidder) order by user_id for update;
      select * into v_seller from public.player_profiles where user_id=v_listing.seller_id;
      select * into v_winner from public.player_profiles where user_id=v_bidder;
      select max(max_bid_mt) into v_second from mtr_private.market_bid_caps where listing_id=v_listing.id and bidder_id<>v_bidder;
      v_sale:=case when v_second is null then v_listing.starting_bid_mt else least(v_top_cap,greatest(v_listing.starting_bid_mt,v_second+mtr_private.market_bid_step(v_second))) end;
      select max_bid_mt into v_cap from mtr_private.market_bid_caps where listing_id=v_listing.id and bidder_id=v_bidder;
      v_net:=floor(v_sale*0.90);
      if (v_seller.save->>'mt')::numeric+v_net>1000000000 then raise exception 'seller_wallet_limit'; end if;
      v_own:=coalesce(v_winner.save->'own','{}'::jsonb); v_qty:=coalesce((v_own->>v_listing.card_id)::integer,0);
      v_own:=jsonb_set(v_own,array[v_listing.card_id],to_jsonb(v_qty+1),true);
      v_winner_save:=jsonb_set(v_winner.save,'{own}',v_own,true);
      v_winner_save:=jsonb_set(v_winner_save,'{mt}',to_jsonb((v_winner.save->>'mt')::numeric+v_cap-v_sale),true);
      v_seller_save:=jsonb_set(v_seller.save,'{mt}',to_jsonb((v_seller.save->>'mt')::numeric+v_net),true);
      update public.player_profiles set save=v_winner_save,revision=revision+1,updated_at=now() where user_id=v_bidder;
      update public.player_profiles set save=v_seller_save,revision=revision+1,updated_at=now() where user_id=v_listing.seller_id;
      update public.market_listings set status='sold',sold_to=v_bidder,sold_at=now(),current_bid_mt=v_sale where id=v_listing.id;
    end if;
    v_count:=v_count+1;
  end loop;
  return v_count;
end;
$$;

create or replace function mtr_private.my_market_bids()
returns table(listing_id uuid,max_bid_mt bigint,is_high_bidder boolean)
language sql security definer set search_path = ''
as $$
  select b.listing_id,b.max_bid_mt,(l.high_bidder_id=auth.uid())
  from mtr_private.market_bid_caps b join public.market_listings l on l.id=b.listing_id
  where b.bidder_id=auth.uid() and auth.uid() is not null and l.status='active'
$$;

-- Preserve the older RPC names without allowing them to bypass auction rules.
create or replace function mtr_private.create_market_listing(p_card_id text,p_price_mt bigint,p_duration_hours integer,p_expected_revision integer)
returns jsonb language sql security definer set search_path = ''
as $$ select mtr_private.create_market_auction($1,$2,$2,$3,$4); $$;
create or replace function mtr_private.buy_market_listing(p_listing_id uuid)
returns jsonb language sql security definer set search_path = ''
as $$ select mtr_private.buy_market_auction($1); $$;
create or replace function mtr_private.cancel_market_listing(p_listing_id uuid)
returns jsonb language sql security definer set search_path = ''
as $$ select mtr_private.cancel_market_auction($1); $$;

-- Keep privileged routines private; expose only narrow authenticated RPC wrappers.
revoke all on function mtr_private.market_bid_step(bigint) from public,anon,authenticated;
revoke all on function mtr_private.create_market_auction(text,bigint,bigint,integer,integer) from public,anon,authenticated;
revoke all on function mtr_private.place_market_bid(uuid,bigint) from public,anon,authenticated;
revoke all on function mtr_private.buy_market_auction(uuid) from public,anon,authenticated;
revoke all on function mtr_private.cancel_market_auction(uuid) from public,anon,authenticated;
revoke all on function mtr_private.settle_due_market_auctions() from public,anon,authenticated;
revoke all on function mtr_private.my_market_bids() from public,anon,authenticated;
grant execute on function mtr_private.create_market_auction(text,bigint,bigint,integer,integer) to authenticated;
grant execute on function mtr_private.place_market_bid(uuid,bigint) to authenticated;
grant execute on function mtr_private.buy_market_auction(uuid) to authenticated;
grant execute on function mtr_private.cancel_market_auction(uuid) to authenticated;
grant execute on function mtr_private.settle_due_market_auctions() to authenticated;
grant execute on function mtr_private.my_market_bids() to authenticated;

create or replace function public.create_market_auction(p_card_id text,p_starting_bid_mt bigint,p_buy_now_mt bigint,p_duration_hours integer,p_expected_revision integer)
returns jsonb language sql security invoker set search_path = ''
as $$ select mtr_private.create_market_auction($1,$2,$3,$4,$5); $$;
create or replace function public.place_market_bid(p_listing_id uuid,p_max_bid_mt bigint)
returns jsonb language sql security invoker set search_path = ''
as $$ select mtr_private.place_market_bid($1,$2); $$;
create or replace function public.buy_market_auction(p_listing_id uuid)
returns jsonb language sql security invoker set search_path = ''
as $$ select mtr_private.buy_market_auction($1); $$;
create or replace function public.cancel_market_auction(p_listing_id uuid)
returns jsonb language sql security invoker set search_path = ''
as $$ select mtr_private.cancel_market_auction($1); $$;
create or replace function public.settle_due_market_auctions()
returns integer language sql security invoker set search_path = ''
as $$ select mtr_private.settle_due_market_auctions(); $$;
create or replace function public.my_market_bids()
returns table(listing_id uuid,max_bid_mt bigint,is_high_bidder boolean)
language sql security invoker set search_path = ''
as $$ select * from mtr_private.my_market_bids(); $$;

revoke all on function public.create_market_auction(text,bigint,bigint,integer,integer) from public,anon;
revoke all on function public.place_market_bid(uuid,bigint) from public,anon;
revoke all on function public.buy_market_auction(uuid) from public,anon;
revoke all on function public.cancel_market_auction(uuid) from public,anon;
revoke all on function public.my_market_bids() from public,anon;
revoke all on function public.settle_due_market_auctions() from public,anon;
grant execute on function public.create_market_auction(text,bigint,bigint,integer,integer) to authenticated;
grant execute on function public.place_market_bid(uuid,bigint) to authenticated;
grant execute on function public.buy_market_auction(uuid) to authenticated;
grant execute on function public.cancel_market_auction(uuid) to authenticated;
grant execute on function public.my_market_bids() to authenticated;
grant execute on function public.settle_due_market_auctions() to authenticated;
