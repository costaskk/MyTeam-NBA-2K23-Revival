-- Public auction cards show handles and prices; keep user UUIDs and bidder IDs private.
revoke select on public.market_listings from anon, authenticated;
grant select (id,seller_handle,card_id,price_mt,status,created_at,ends_at,starting_bid_mt,buy_now_mt,current_bid_mt,bid_count)
  on public.market_listings to anon, authenticated;
