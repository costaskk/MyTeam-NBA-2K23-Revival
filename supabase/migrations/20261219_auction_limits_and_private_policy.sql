-- Match NBA 2K's 100,000 MT Buy Now cap and make the private table's deny policy explicit.
update public.market_listings set buy_now_mt = null where buy_now_mt > 100000;
alter table public.market_listings drop constraint if exists market_listings_buy_now_mt_check;
alter table public.market_listings add constraint market_listings_buy_now_mt_check
  check (buy_now_mt is null or buy_now_mt between starting_bid_mt and 100000);

drop policy if exists market_bid_caps_no_direct_access on mtr_private.market_bid_caps;
create policy market_bid_caps_no_direct_access on mtr_private.market_bid_caps
  for all to public using (false) with check (false);
