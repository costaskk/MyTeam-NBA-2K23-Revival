-- Keep transaction and profile mutation functions out of the exposed REST schema.
create schema if not exists mtr_private;
revoke all on schema mtr_private from public, anon, authenticated;
grant usage on schema mtr_private to authenticated, supabase_auth_admin;

alter function public.create_player_profile() set schema mtr_private;
alter function public.save_player_progress(jsonb, integer, boolean) set schema mtr_private;
alter function public.create_market_listing(text, bigint, integer, integer) set schema mtr_private;
alter function public.buy_market_listing(uuid) set schema mtr_private;
alter function public.cancel_market_listing(uuid) set schema mtr_private;

alter function mtr_private.create_player_profile() set search_path = '';
alter function mtr_private.save_player_progress(jsonb, integer, boolean) set search_path = '';
alter function mtr_private.create_market_listing(text, bigint, integer, integer) set search_path = '';
alter function mtr_private.buy_market_listing(uuid) set search_path = '';
alter function mtr_private.cancel_market_listing(uuid) set search_path = '';

revoke all on function mtr_private.create_player_profile() from public, anon, authenticated;
grant execute on function mtr_private.create_player_profile() to supabase_auth_admin;

revoke all on function mtr_private.save_player_progress(jsonb, integer, boolean) from public, anon, authenticated;
grant execute on function mtr_private.save_player_progress(jsonb, integer, boolean) to authenticated;
revoke all on function mtr_private.create_market_listing(text, bigint, integer, integer) from public, anon, authenticated;
grant execute on function mtr_private.create_market_listing(text, bigint, integer, integer) to authenticated;
revoke all on function mtr_private.buy_market_listing(uuid) from public, anon, authenticated;
grant execute on function mtr_private.buy_market_listing(uuid) to authenticated;
revoke all on function mtr_private.cancel_market_listing(uuid) from public, anon, authenticated;
grant execute on function mtr_private.cancel_market_listing(uuid) to authenticated;

create or replace function public.save_player_progress(
  p_save jsonb,
  p_expected_revision integer,
  p_import_local boolean default false
)
returns jsonb language sql security invoker set search_path = ''
as $$ select mtr_private.save_player_progress($1, $2, $3); $$;

create or replace function public.create_market_listing(
  p_card_id text,
  p_price_mt bigint,
  p_duration_hours integer,
  p_expected_revision integer
)
returns jsonb language sql security invoker set search_path = ''
as $$ select mtr_private.create_market_listing($1, $2, $3, $4); $$;

create or replace function public.buy_market_listing(p_listing_id uuid)
returns jsonb language sql security invoker set search_path = ''
as $$ select mtr_private.buy_market_listing($1); $$;

create or replace function public.cancel_market_listing(p_listing_id uuid)
returns jsonb language sql security invoker set search_path = ''
as $$ select mtr_private.cancel_market_listing($1); $$;

revoke all on function public.save_player_progress(jsonb, integer, boolean) from public, anon;
revoke all on function public.create_market_listing(text, bigint, integer, integer) from public, anon;
revoke all on function public.buy_market_listing(uuid) from public, anon;
revoke all on function public.cancel_market_listing(uuid) from public, anon;
grant execute on function public.save_player_progress(jsonb, integer, boolean) to authenticated;
grant execute on function public.create_market_listing(text, bigint, integer, integer) to authenticated;
grant execute on function public.buy_market_listing(uuid) to authenticated;
grant execute on function public.cancel_market_listing(uuid) to authenticated;

drop policy profile_read_own on public.player_profiles;
create policy profile_read_own on public.player_profiles for select to authenticated
  using (user_id = (select auth.uid()));

create index if not exists market_active_by_price
  on public.market_listings(price_mt, ends_at) where status = 'active';
create index if not exists market_sold_to on public.market_listings(sold_to);
