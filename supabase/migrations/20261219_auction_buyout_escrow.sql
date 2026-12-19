-- Allow the current leader to use escrowed MT toward Buy Now.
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


