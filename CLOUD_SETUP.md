# Cloud profiles and auction house

The launcher still works offline. Cloud features use the separate `myteam-revival-2k23` Supabase project in `eu-central-1` for sign-in, synced profiles, and a shared auction house. Its schema is applied through the migrations in `supabase/migrations/`. The app has the public project URL and publishable key prefilled in its client code; the publishable key is meant for client apps and is not a service credential.

## Set up a free Supabase project

1. In Supabase, open project `myteam-revival-2k23` and go to **Authentication → URL Configuration**.
2. Add `http://localhost:2323/**` to **Redirect URLs** for launcher email confirmations. If the launcher uses another port, allow that local origin instead.
3. Start MyTEAM Revival and create an account or sign in. Email confirmation may be required based on the project's Auth settings; confirm from the email, return to the launcher, and sign in.

The web companion is in the `web/` folder. `python web/build_assets.py` builds it from the Windows app's own pages. Supabase Edge Functions rewrite HTML to plain text on the default project domain, so host this static site on Vercel or another static host; the auction API and account backend remain in Supabase. The function `myteam-web` only sends visitors on to the Vercel address.

### Deploy the companion with Vercel

1. Import `costaskk/MyTeam-NBA-2K23-Revival` into Vercel.
2. Set **Root Directory** to `web`, **Framework Preset** to **Other**, and leave the build command empty. The page is plain HTML, CSS, and JavaScript.
3. After the first deployment, copy its production `https://...vercel.app` URL.
4. In Supabase **Authentication → URL Configuration**, set **Site URL** to that production URL, and add the production URL plus Vercel preview URLs to **Redirect URLs**. Keep `http://localhost:2323/**` for the Windows launcher. The companion requests its current origin after signup, so it must be on the allowlist for email confirmation to return to the correct page.
5. Redeploy after changing hosting or auth settings. Phones can then use **Add to Home screen**. A new web-only account picks a first star and starts its club.

The Vercel Hobby plan is free for personal, non-commercial use; if you monetize the community or use the site commercially, choose a plan and host whose terms cover that use. [Vercel Hobby terms](https://vercel.com/legal/terms).

**Version 1.4.0 and later** need `supabase/migrations/20261223_v14_profile.sql` once: open the project's SQL Editor, paste the file and run it. Until then the online profile refuses cards and MT earned in packs and games.

**Version 1.7.0 and later** need `supabase/migrations/20261223_versus.sql` once, in the same way, for Head to Head. It adds three closed tables and four functions and changes nothing that exists. Until then the Head to Head page says that the update is missing; everything else works as before.

**Version 1.10.0 and later**: run `supabase/migrations/20261224_collection_rewards.sql` once, in the same way. It adds rules for the new collection rewards and Vault players and keeps them out of the Auction House. The app works without it, but the profile then does not check these cards.

To recreate this backend in a different Supabase project, run the migrations in `supabase/migrations/` in filename order. Never put a secret or service-role key in the launcher.

The app stores the public project URL/key and the user's session in that browser's local storage. Do not share a browser profile with someone you do not trust. Use **Sync now** after signing in on another computer. The first sync asks whether to load cloud progress or import the current device save. After initialization, MT and card ownership are server-authoritative; other progress fields sync with revision conflict prompts. Keep the existing JSON export as an extra backup.

## Auction behavior

Auctions last 4, 12, or 24 hours. Sellers choose a starting bid (up to 100,000 MT) and may set an optional Buy Now price up to 100,000 MT. Bids use a private maximum-bid ceiling: the current price rises by 50 MT steps only as needed, and a ceiling cannot exceed Buy Now when set. Without Buy Now, bids have no fixed cap; the bidder must have enough MT for their maximum. MT is reserved while a user leads, returned when they are outbid, and any unused maximum is refunded at settlement. One card is escrowed while listed; an auction with no bids returns it when next settled. Buy Now closes the auction immediately. A winning sale pays the seller 90% (10% fee). Sellers can cancel only before the first bid. Only initialized cloud profiles can list, bid, or buy, and balances/ownership are validated transactionally in the database. Auction settlement runs when a signed-in player refreshes the auction house; public visitors can browse auctions but do not trigger account-changing settlement.

This is a hobby implementation. Initial local-save import is trusted, so it is not cheat-proof. There is no cash purchase or real-money value. Live NBA 2K23 matches are not included: the launcher has no NBA 2K server integration. Online match rooms or simulated matches can be added separately later.

## Free-tier note

Supabase currently publishes a free plan with hosted Postgres and Auth, suitable for prototyping at this scale. Free projects may pause after one week of inactivity; usage and plan terms can change. Review [Supabase pricing](https://supabase.com/pricing) before relying on it for a public community. The SQL migration can later be moved to a paid Supabase plan or another Postgres host without changing the app's client contract.
