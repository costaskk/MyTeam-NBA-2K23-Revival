-- Keep a bidder's escrow/refund state explicit so completed listings can show
-- every participant and a refund can never be claimed twice.
alter table mtr_private.market_bid_caps
  add column if not exists refunded_at timestamptz;

create or replace function mtr_private.reset_market_bid_refund()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    new.refunded_at := null;
    return new;
  end if;
  if new.max_bid_mt is distinct from old.max_bid_mt then
    new.refunded_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists market_bid_caps_reset_refund on mtr_private.market_bid_caps;
create trigger market_bid_caps_reset_refund
before insert or update of max_bid_mt on mtr_private.market_bid_caps
for each row execute function mtr_private.reset_market_bid_refund();

create or replace function mtr_private.mark_market_bid_refunds()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.high_bidder_id is not null and (
    new.high_bidder_id is distinct from old.high_bidder_id
    or (new.status in ('sold','claimed','ended','cancelled') and new.sold_to is distinct from old.high_bidder_id)
  ) then
    update mtr_private.market_bid_caps
      set refunded_at = coalesce(refunded_at, now())
      where listing_id = new.id and bidder_id = old.high_bidder_id;
  end if;
  return new;
end;
$$;

drop trigger if exists market_listings_mark_bid_refunds on public.market_listings;
create trigger market_listings_mark_bid_refunds
after update of high_bidder_id, status, sold_to on public.market_listings
for each row execute function mtr_private.mark_market_bid_refunds();

-- Earlier auction code already returned escrow when a bidder lost the lead.
-- Mark those existing returns so the new claim button cannot pay them twice.
update mtr_private.market_bid_caps b
set refunded_at = coalesce(b.refunded_at, b.updated_at, now())
from public.market_listings l
where l.id = b.listing_id
  and b.refunded_at is null
  and (
    (l.status = 'active' and b.bidder_id is distinct from l.high_bidder_id)
    or (l.status in ('sold','claimed') and b.bidder_id is distinct from l.sold_to)
    or l.status in ('ended','cancelled')
  );

drop function if exists public.my_market_auctions();
drop function if exists mtr_private.my_market_auctions();

create function mtr_private.my_market_auctions()
returns table(
  id uuid, card_id text, status text, seller_handle text, counterparty_handle text,
  current_bid_mt bigint, starting_bid_mt bigint, buy_now_mt bigint, bid_count integer,
  ends_at timestamptz, is_seller boolean, is_buyer boolean, my_accepted boolean,
  counterparty_accepted boolean, sale_price_mt bigint, completed_at timestamptz,
  is_bidder boolean, my_max_bid_mt bigint, bid_refunded boolean, refund_mt bigint
)
language sql
security definer
set search_path = ''
as $$
  select l.id, l.card_id, l.status, l.seller_handle,
    case when l.seller_id = auth.uid() then bp.handle else sp.handle end,
    l.current_bid_mt, l.starting_bid_mt, l.buy_now_mt, l.bid_count, l.ends_at,
    l.seller_id = auth.uid(),
    l.sold_to = auth.uid() or (l.status = 'active' and l.high_bidder_id = auth.uid()),
    case when l.seller_id = auth.uid() then l.seller_accepted_at is not null
         when l.sold_to = auth.uid() then l.buyer_accepted_at is not null
         else mb.refunded_at is not null end,
    case when l.seller_id = auth.uid() then l.buyer_accepted_at is not null
         when l.sold_to = auth.uid() then l.seller_accepted_at is not null else false end,
    case when l.status in ('sold','claimed') then l.current_bid_mt else null end,
    l.completed_at,
    mb.bidder_id is not null, mb.max_bid_mt, mb.refunded_at is not null,
    case when mb.bidder_id is not null and mb.refunded_at is null and l.sold_to is distinct from auth.uid()
      then mb.max_bid_mt else 0 end
  from public.market_listings l
  left join public.player_profiles sp on sp.user_id = l.seller_id
  left join public.player_profiles bp on bp.user_id = l.sold_to
  left join mtr_private.market_bid_caps mb on mb.listing_id = l.id and mb.bidder_id = auth.uid()
  where auth.uid() is not null
    and (l.seller_id = auth.uid() or l.sold_to = auth.uid() or mb.bidder_id = auth.uid())
  order by coalesce(l.sold_at, l.ends_at) desc nulls first
  limit 300;
$$;

create function public.my_market_auctions()
returns table(
  id uuid, card_id text, status text, seller_handle text, counterparty_handle text,
  current_bid_mt bigint, starting_bid_mt bigint, buy_now_mt bigint, bid_count integer,
  ends_at timestamptz, is_seller boolean, is_buyer boolean, my_accepted boolean,
  counterparty_accepted boolean, sale_price_mt bigint, completed_at timestamptz,
  is_bidder boolean, my_max_bid_mt bigint, bid_refunded boolean, refund_mt bigint
)
language sql
security invoker
set search_path = ''
as $$ select * from mtr_private.my_market_auctions(); $$;

create or replace function mtr_private.claim_market_bid_refund(p_listing_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_listing public.market_listings%rowtype;
  v_profile public.player_profiles%rowtype;
  v_bid mtr_private.market_bid_caps%rowtype;
  v_save jsonb;
  v_refund bigint := 0;
begin
  if v_user is null then raise exception 'sign_in_required' using errcode = '28000'; end if;
  select * into v_listing from public.market_listings where id = p_listing_id for update;
  if not found or v_listing.status not in ('sold','claimed','ended') then
    raise exception 'auction_result_not_ready' using errcode = '55000';
  end if;
  if v_listing.sold_to = v_user or v_listing.seller_id = v_user then
    raise exception 'not_a_losing_bidder' using errcode = '42501';
  end if;
  select * into v_bid from mtr_private.market_bid_caps
    where listing_id = p_listing_id and bidder_id = v_user for update;
  if not found then raise exception 'bid_not_found' using errcode = '42501'; end if;
  select * into v_profile from public.player_profiles where user_id = v_user for update;
  if v_bid.refunded_at is null then
    v_refund := v_bid.max_bid_mt;
    v_save := jsonb_set(v_profile.save, '{mt}', to_jsonb(coalesce((v_profile.save->>'mt')::numeric,0) + v_refund), true);
    update public.player_profiles set save = v_save, revision = revision + 1, updated_at = now() where user_id = v_user;
    update mtr_private.market_bid_caps set refunded_at = now() where listing_id = p_listing_id and bidder_id = v_user;
  else
    v_save := v_profile.save;
  end if;
  select save into v_save from public.player_profiles where user_id = v_user;
  return jsonb_build_object('save', v_save, 'revision', (select revision from public.player_profiles where user_id = v_user), 'outcome', 'refunded', 'refund_mt', v_refund);
end;
$$;

create function public.claim_market_bid_refund(p_listing_id uuid)
returns jsonb
language sql
security invoker
set search_path = ''
as $$ select mtr_private.claim_market_bid_refund($1); $$;

revoke all on function mtr_private.reset_market_bid_refund() from public, anon, authenticated;
revoke all on function mtr_private.mark_market_bid_refunds() from public, anon, authenticated;
revoke all on function mtr_private.my_market_auctions() from public, anon, authenticated;
revoke all on function mtr_private.claim_market_bid_refund(uuid) from public, anon, authenticated;
revoke all on function public.my_market_auctions() from public, anon;
revoke all on function public.claim_market_bid_refund(uuid) from public, anon;
grant execute on function mtr_private.my_market_auctions() to authenticated;
grant execute on function mtr_private.claim_market_bid_refund(uuid) to authenticated;
grant execute on function public.my_market_auctions() to authenticated;
grant execute on function public.claim_market_bid_refund(uuid) to authenticated;

-- Per-profile 2KDB cache sync. Each player keeps their own scraped art and
-- exact card sheets; only that authenticated profile can read its cache.
create table if not exists public.player_card_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '{"v":3,"art":{},"st":{},"sets":{},"an":{}}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.player_card_data enable row level security;
drop policy if exists player_card_data_read_own on public.player_card_data;
create policy player_card_data_read_own on public.player_card_data
  for select to authenticated using (user_id = auth.uid());
revoke all on public.player_card_data from anon, authenticated;
grant select on public.player_card_data to authenticated;

create or replace function mtr_private.get_my_card_data()
returns jsonb language sql security definer set search_path = '' as $$
  select coalesce((select d.data from public.player_card_data d where d.user_id = auth.uid()),
    '{"v":3,"art":{},"st":{},"sets":{},"an":{}}'::jsonb)
$$;

create or replace function mtr_private.save_my_card_data(p_data jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'sign_in_required' using errcode = '28000'; end if;
  if jsonb_typeof(p_data) <> 'object'
    or jsonb_typeof(p_data->'art') <> 'object'
    or jsonb_typeof(p_data->'st') <> 'object'
    or octet_length(p_data::text) > 3000000
    or jsonb_object_length(p_data->'art') > 5000
    or jsonb_object_length(p_data->'st') > 5000 then
    raise exception 'card_cache_invalid' using errcode = '22023';
  end if;
  insert into public.player_card_data(user_id,data,updated_at)
    values(auth.uid(),p_data,now())
    on conflict(user_id) do update set data=excluded.data,updated_at=now();
  return jsonb_build_object('ok',true);
end;
$$;

create or replace function public.get_my_card_data()
returns jsonb language sql security invoker set search_path = '' as $$
  select mtr_private.get_my_card_data()
$$;
create or replace function public.save_my_card_data(p_data jsonb)
returns jsonb language sql security invoker set search_path = '' as $$
  select mtr_private.save_my_card_data($1)
$$;

revoke all on function mtr_private.get_my_card_data() from public, anon, authenticated;
revoke all on function mtr_private.save_my_card_data(jsonb) from public, anon, authenticated;
revoke all on function public.get_my_card_data() from public, anon;
revoke all on function public.save_my_card_data(jsonb) from public, anon;
grant execute on function mtr_private.get_my_card_data() to authenticated;
grant execute on function mtr_private.save_my_card_data(jsonb) to authenticated;
grant execute on function public.get_my_card_data() to authenticated;
grant execute on function public.save_my_card_data(jsonb) to authenticated;
