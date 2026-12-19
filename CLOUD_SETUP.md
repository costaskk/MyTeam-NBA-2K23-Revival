# Cloud profiles and auction house

The launcher still works offline. Cloud features use the separate `myteam-revival-2k23` Supabase project in `eu-central-1` for sign-in, synced profiles, and a shared fixed-price auction house. Its schema has already been applied. The app has the public project URL and publishable key prefilled in its client code; the publishable key is meant for client apps and is not a service credential.

## Set up a free Supabase project

1. In Supabase, open project `myteam-revival-2k23` and go to **Authentication → URL Configuration**.
2. Add `http://localhost:2323/**` to **Redirect URLs** for launcher email confirmations. If the launcher uses another port, allow that local origin instead.
3. Start MyTEAM Revival and create an account or sign in. Email confirmation may be required based on the project's Auth settings; confirm from the email, return to the launcher, and sign in.

The Android/browser companion is in the `web/` folder. Supabase Edge Functions cannot serve HTML from the default project domain, so these files need a separate static host (or a custom domain on the Edge Function) before they can be opened as a website. The auction API and account backend are live independently. Once hosted, the page does not need NBA 2K23; Android Chrome can install it with **Add to Home screen**. A new web-only account can create a starter test profile so it has MT and cards to trade.

To recreate this backend in a different Supabase project, run `supabase/migrations/20261219_profiles_auction.sql` followed by `supabase/migrations/20261219_private_rpc.sql` from SQL Editor. Never put a secret or service-role key in the launcher.

The app stores the public project URL/key and the user's session in that browser's local storage. Do not share a browser profile with someone you do not trust. Use **Sync now** after signing in on another computer. The first sync asks whether to load cloud progress or import the current device save. After initialization, MT and card ownership are server-authoritative; other progress fields sync with revision conflict prompts. Keep the existing JSON export as an extra backup.

## Auction behavior

Listings are fixed-price, last 24 hours to 7 days, and escrow one card while listed. Purchases atomically transfer the card and MT; the seller receives 90% (10% fee). A seller can cancel an active listing, including one that has expired, to return the card. Only accounts with initialized cloud profiles can buy or list. Listing prices and balances are validated in the database.

This is a hobby implementation. Initial local-save import is trusted, so it is not cheat-proof. There is no cash purchase or real-money value. Live NBA 2K23 matches are not included: the launcher has no NBA 2K server integration. Online match rooms or simulated matches can be added separately later.

## Free-tier note

Supabase currently publishes a free plan with hosted Postgres and Auth, suitable for prototyping at this scale. Free projects may pause after one week of inactivity; usage and plan terms can change. Review [Supabase pricing](https://supabase.com/pricing) before relying on it for a public community. The SQL migration can later be moved to a paid Supabase plan or another Postgres host without changing the app's client contract.
