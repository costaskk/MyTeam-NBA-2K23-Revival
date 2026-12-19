# Cloud profiles and auction house

The launcher still works offline. Cloud features use the separate `myteam-revival-2k23` Supabase project in `eu-central-1` for sign-in, synced profiles, and a shared fixed-price auction house. Its schema has already been applied. The app has the public project URL and publishable key prefilled in its client code; the publishable key is meant for client apps and is not a service credential.

## Set up a free Supabase project

1. In Supabase, open project `myteam-revival-2k23` and go to **Authentication → URL Configuration**.
2. Add `http://localhost:2323/**` to **Redirect URLs** for launcher email confirmations. If the launcher uses another port, allow that local origin instead.
3. Start MyTEAM Revival and create an account or sign in. Email confirmation may be required based on the project's Auth settings; confirm from the email, return to the launcher, and sign in.

The Android/browser companion is in the `web/` folder. Supabase Edge Functions rewrite HTML to plain text on the default project domain, so host this static site on Vercel or another static host; the auction API and account backend remain in Supabase.

### Deploy the companion with Vercel

1. Import `costaskk/MyTeam-NBA-2K23-Revival` into Vercel.
2. Set **Root Directory** to `web`, **Framework Preset** to **Other**, and leave the build command empty. The page is plain HTML, CSS, and JavaScript.
3. After the first deployment, copy its production `https://...vercel.app` URL.
4. In Supabase **Authentication → URL Configuration**, set **Site URL** to that production URL, and add the production URL plus Vercel preview URLs to **Redirect URLs**. Keep `http://localhost:2323/**` for the Windows launcher. The companion requests its current origin after signup, so it must be on the allowlist for email confirmation to return to the correct page.
5. Redeploy after changing hosting or auth settings. Android Chrome can then use **Add to Home screen**. A new web-only account can create a starter test profile.

The Vercel Hobby plan is free for personal, non-commercial use; if you monetize the community or use the site commercially, choose a plan and host whose terms cover that use. [Vercel Hobby terms](https://vercel.com/legal/terms).

To recreate this backend in a different Supabase project, run `supabase/migrations/20261219_profiles_auction.sql` followed by `supabase/migrations/20261219_private_rpc.sql` from SQL Editor. Never put a secret or service-role key in the launcher.

The app stores the public project URL/key and the user's session in that browser's local storage. Do not share a browser profile with someone you do not trust. Use **Sync now** after signing in on another computer. The first sync asks whether to load cloud progress or import the current device save. After initialization, MT and card ownership are server-authoritative; other progress fields sync with revision conflict prompts. Keep the existing JSON export as an extra backup.

## Auction behavior

Listings are fixed-price, last 24 hours to 7 days, and escrow one card while listed. Purchases atomically transfer the card and MT; the seller receives 90% (10% fee). A seller can cancel an active listing, including one that has expired, to return the card. Only accounts with initialized cloud profiles can buy or list. Listing prices and balances are validated in the database.

This is a hobby implementation. Initial local-save import is trusted, so it is not cheat-proof. There is no cash purchase or real-money value. Live NBA 2K23 matches are not included: the launcher has no NBA 2K server integration. Online match rooms or simulated matches can be added separately later.

## Free-tier note

Supabase currently publishes a free plan with hosted Postgres and Auth, suitable for prototyping at this scale. Free projects may pause after one week of inactivity; usage and plan terms can change. Review [Supabase pricing](https://supabase.com/pricing) before relying on it for a public community. The SQL migration can later be moved to a paid Supabase plan or another Postgres host without changing the app's client contract.
