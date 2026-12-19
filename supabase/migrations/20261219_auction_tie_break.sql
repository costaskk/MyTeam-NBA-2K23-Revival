-- Keep the incumbent in the lead when two proxy bids have the same maximum.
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


