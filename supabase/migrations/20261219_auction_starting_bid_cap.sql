-- NBA 2K23 allows up to 100,000 MT for a starting bid; bids may exceed it.
update public.market_listings set starting_bid_mt=least(starting_bid_mt,100000), current_bid_mt=case when high_bidder_id is null then least(current_bid_mt,100000) else current_bid_mt end where starting_bid_mt>100000 or (high_bidder_id is null and current_bid_mt>100000);
alter table public.market_listings drop constraint if exists market_listings_starting_bid_mt_check;
alter table public.market_listings add constraint market_listings_starting_bid_mt_check check (starting_bid_mt between 500 and 100000);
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


