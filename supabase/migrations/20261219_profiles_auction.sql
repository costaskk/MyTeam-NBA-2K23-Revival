-- MyTEAM Revival cloud profiles and a transactional, shared auction house.
-- Apply once to a Supabase project from SQL Editor or Supabase CLI.
create table if not exists public.player_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  handle text not null unique check (handle ~ '^[A-Za-z0-9_]{3,20}$'),
  save jsonb,
  revision integer not null default 0 check (revision >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint player_save_is_object check (save is null or jsonb_typeof(save) = 'object')
);

create table if not exists public.market_listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.player_profiles(user_id) on delete cascade,
  seller_handle text not null,
  card_id text not null check (card_id ~ '^K[0-9]{1,9}$'),
  price_mt bigint not null check (price_mt between 500 and 200000),
  status text not null default 'active' check (status in ('active','sold','cancelled')),
  created_at timestamptz not null default now(),
  ends_at timestamptz not null,
  sold_to uuid references public.player_profiles(user_id),
  sold_at timestamptz,
  check (ends_at > created_at)
);
create index if not exists market_active_by_expiry on public.market_listings(ends_at, price_mt) where status = 'active';
create index if not exists market_seller_active on public.market_listings(seller_id, ends_at) where status = 'active';

alter table public.player_profiles enable row level security;
alter table public.market_listings enable row level security;
revoke all on public.player_profiles from anon, authenticated;
revoke all on public.market_listings from anon, authenticated;
grant select on public.player_profiles to authenticated;
grant select on public.market_listings to anon, authenticated;

create policy profile_read_own on public.player_profiles for select to authenticated using (user_id = auth.uid());
create policy market_read_active on public.market_listings for select to anon, authenticated
  using ((status = 'active' and ends_at > now()) or seller_id = (select auth.uid()));

create or replace function public.create_player_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_handle text;
begin
  v_handle := coalesce(new.raw_user_meta_data ->> 'handle', '');
  insert into public.player_profiles(user_id, handle)
  values (new.id, v_handle);
  return new;
end;
$$;
revoke all on function public.create_player_profile() from public, anon, authenticated;
drop trigger if exists create_player_profile_after_signup on auth.users;
create trigger create_player_profile_after_signup
  after insert on auth.users
  for each row execute function public.create_player_profile();

create or replace function public.save_player_progress(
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
    v_save := p_save;
  else
    -- Keep wallet and owned cards authoritative on the server after initial import.
    -- p_import_local cannot bypass this check once a profile has been initialized.
    v_save := (p_save - 'mt' - 'own') || jsonb_build_object(
      'mt', coalesce(v_profile.save -> 'mt', '0'::jsonb),
      'own', coalesce(v_profile.save -> 'own', '{}'::jsonb)
    );
  end if;
  update public.player_profiles
    set save = v_save, revision = revision + 1, updated_at = now()
    where user_id = auth.uid();
  return jsonb_build_object('save', v_save, 'revision', v_profile.revision + 1);
end;
$$;

create or replace function public.create_market_listing(
  p_card_id text,
  p_price_mt bigint,
  p_duration_hours integer,
  p_expected_revision integer
)
returns jsonb
language plpgsql
security definer
set search_path = ''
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
  if p_price_mt < 500 or p_price_mt > 200000 then raise exception 'price_out_of_range' using errcode = '22023'; end if;
  if p_duration_hours not between 1 and 168 then raise exception 'duration_out_of_range' using errcode = '22023'; end if;
  select * into v_profile from public.player_profiles where user_id = auth.uid() for update;
  if v_profile.save is null then raise exception 'import_progress_first' using errcode = '55000'; end if;
  if v_profile.revision <> p_expected_revision then raise exception 'save_conflict' using errcode = '40001'; end if;
  v_own := coalesce(v_profile.save -> 'own', '{}'::jsonb);
  v_qty := coalesce((v_own ->> p_card_id)::integer, 0);
  if v_qty < 1 then raise exception 'card_not_owned' using errcode = '42501'; end if;
  if v_qty = 1 then v_own := v_own - p_card_id;
  else v_own := jsonb_set(v_own, array[p_card_id], to_jsonb(v_qty - 1), true); end if;
  v_save := jsonb_set(v_profile.save, '{own}', v_own, true);
  update public.player_profiles set save = v_save, revision = revision + 1, updated_at = now() where user_id = auth.uid();
  insert into public.market_listings(seller_id, seller_handle, card_id, price_mt, ends_at)
    values (auth.uid(), v_profile.handle, p_card_id, p_price_mt, now() + make_interval(hours => p_duration_hours))
    returning * into v_listing;
  return jsonb_build_object('listing', to_jsonb(v_listing), 'save', v_save, 'revision', v_profile.revision + 1);
end;
$$;

create or replace function public.buy_market_listing(p_listing_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_buyer_id uuid := auth.uid();
  v_seller_id uuid;
  v_buyer public.player_profiles%rowtype;
  v_seller public.player_profiles%rowtype;
  v_listing public.market_listings%rowtype;
  v_buyer_save jsonb;
  v_seller_save jsonb;
  v_own jsonb;
  v_qty integer;
  v_price numeric;
  v_net numeric;
begin
  if v_buyer_id is null then raise exception 'sign_in_required' using errcode = '28000'; end if;
  select seller_id into v_seller_id from public.market_listings where id = p_listing_id;
  if not found then raise exception 'listing_not_found' using errcode = 'P0002'; end if;
  if v_seller_id = v_buyer_id then raise exception 'cannot_buy_own_listing' using errcode = '22023'; end if;
  -- Take profile locks in stable order so simultaneous sales cannot deadlock.
  perform user_id from public.player_profiles where user_id in (v_buyer_id, v_seller_id) order by user_id for update;
  select * into v_listing from public.market_listings where id = p_listing_id for update;
  if v_listing.status <> 'active' or v_listing.ends_at <= now() then raise exception 'listing_unavailable' using errcode = '55000'; end if;
  select * into v_buyer from public.player_profiles where user_id = v_buyer_id;
  select * into v_seller from public.player_profiles where user_id = v_seller_id;
  if v_buyer.save is null or v_seller.save is null then raise exception 'profile_not_imported' using errcode = '55000'; end if;
  v_price := v_listing.price_mt;
  if coalesce((v_buyer.save ->> 'mt')::numeric, 0) < v_price then raise exception 'not_enough_mt' using errcode = '22023'; end if;
  v_own := coalesce(v_buyer.save -> 'own', '{}'::jsonb);
  v_qty := coalesce((v_own ->> v_listing.card_id)::integer, 0);
  v_own := jsonb_set(v_own, array[v_listing.card_id], to_jsonb(v_qty + 1), true);
  v_buyer_save := jsonb_set(v_buyer.save, '{own}', v_own, true);
  v_buyer_save := jsonb_set(v_buyer_save, '{mt}', to_jsonb((v_buyer.save ->> 'mt')::numeric - v_price), true);
  v_net := floor(v_price * 0.90);
  if (v_seller.save ->> 'mt')::numeric + v_net > 1000000000 then raise exception 'seller_wallet_limit' using errcode = '22023'; end if;
  v_seller_save := jsonb_set(v_seller.save, '{mt}', to_jsonb((v_seller.save ->> 'mt')::numeric + v_net), true);
  update public.player_profiles set save = v_buyer_save, revision = revision + 1, updated_at = now() where user_id = v_buyer_id;
  update public.player_profiles set save = v_seller_save, revision = revision + 1, updated_at = now() where user_id = v_seller_id;
  update public.market_listings set status = 'sold', sold_to = v_buyer_id, sold_at = now() where id = p_listing_id;
  return jsonb_build_object('save', v_buyer_save, 'revision', v_buyer.revision + 1, 'seller_net_mt', v_net);
end;
$$;

create or replace function public.cancel_market_listing(p_listing_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.player_profiles%rowtype;
  v_listing public.market_listings%rowtype;
  v_save jsonb;
  v_own jsonb;
  v_qty integer;
begin
  if auth.uid() is null then raise exception 'sign_in_required' using errcode = '28000'; end if;
  select * into v_profile from public.player_profiles where user_id = auth.uid() for update;
  if not found or v_profile.save is null then raise exception 'profile_missing' using errcode = 'P0002'; end if;
  select * into v_listing from public.market_listings where id = p_listing_id and seller_id = auth.uid() for update;
  if not found or v_listing.status <> 'active' then raise exception 'listing_unavailable' using errcode = '55000'; end if;
  v_own := coalesce(v_profile.save -> 'own', '{}'::jsonb);
  v_qty := coalesce((v_own ->> v_listing.card_id)::integer, 0);
  v_own := jsonb_set(v_own, array[v_listing.card_id], to_jsonb(v_qty + 1), true);
  v_save := jsonb_set(v_profile.save, '{own}', v_own, true);
  update public.player_profiles set save = v_save, revision = revision + 1, updated_at = now() where user_id = auth.uid();
  update public.market_listings set status = 'cancelled' where id = p_listing_id;
  return jsonb_build_object('save', v_save, 'revision', v_profile.revision + 1);
end;
$$;

revoke all on function public.save_player_progress(jsonb, integer, boolean) from public, anon;
revoke all on function public.create_market_listing(text, bigint, integer, integer) from public, anon;
revoke all on function public.buy_market_listing(uuid) from public, anon;
revoke all on function public.cancel_market_listing(uuid) from public, anon;
grant execute on function public.save_player_progress(jsonb, integer, boolean) to authenticated;
grant execute on function public.create_market_listing(text, bigint, integer, integer) to authenticated;
grant execute on function public.buy_market_listing(uuid) to authenticated;
grant execute on function public.cancel_market_listing(uuid) to authenticated;
