-- Preserve old RPC names while enforcing the timed-auction rules server-side.
create or replace function mtr_private.create_market_listing(p_card_id text,p_price_mt bigint,p_duration_hours integer,p_expected_revision integer)
returns jsonb language sql security definer set search_path = ''
as $$ select mtr_private.create_market_auction($1,$2,$2,$3,$4); $$;

create or replace function mtr_private.buy_market_listing(p_listing_id uuid)
returns jsonb language sql security definer set search_path = ''
as $$ select mtr_private.buy_market_auction($1); $$;

create or replace function mtr_private.cancel_market_listing(p_listing_id uuid)
returns jsonb language sql security definer set search_path = ''
as $$ select mtr_private.cancel_market_auction($1); $$;
