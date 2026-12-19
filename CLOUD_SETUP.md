# Cloud profiles and auction house

The launcher still works offline. Cloud features are optional and use Supabase's free tier for sign-in, synced profiles, and a shared fixed-price auction house. A small group (around ten concurrent players) should fit comfortably within the free tier's published limits, but Supabase Free projects can pause after a period without activity and do not include a production uptime guarantee. Check the current plan limits before inviting players.

## Set up a free Supabase project

1. Create a project at [supabase.com](https://supabase.com/). Choose a strong database password and keep it private.
2. Open **SQL Editor**, create a query, paste in `supabase/migrations/20261219_profiles_auction.sql`, and run it once.
3. In **Project Settings → API**, copy the Project URL and the **publishable key** (or legacy anon key). Never use a secret or service-role key in the launcher.
4. Open **Authentication → URL Configuration** and allow the local launcher's redirect URL, `http://localhost:2323/`. If your launcher uses another port, allow that exact local origin instead.
5. Start MyTEAM Revival, open **Settings**, enter the URL and publishable key, then create an account or sign in. Email confirmation may be required based on your Supabase Auth settings; confirm from the email, return to the launcher, and sign in.

The app stores the public project URL/key and the user's session in that browser's local storage. Do not share a browser profile with someone you do not trust. Use **Sync now** after signing in on another computer. The first sync asks whether to load cloud progress or import the current device save. After initialization, MT and card ownership are server-authoritative; other progress fields sync with revision conflict prompts. Keep the existing JSON export as an extra backup.

## Auction behavior

Listings are fixed-price, last 24 hours to 7 days, and escrow one card while listed. Purchases atomically transfer the card and MT; the seller receives 90% (10% fee). A seller can cancel an active listing, including one that has expired, to return the card. Only accounts with initialized cloud profiles can buy or list. Listing prices and balances are validated in the database.

This is a hobby implementation. Initial local-save import is trusted, so it is not cheat-proof. There is no cash purchase or real-money value. Live NBA 2K23 matches are not included: the launcher has no NBA 2K server integration. Online match rooms or simulated matches can be added separately later.

## Free-tier note

Supabase currently publishes a free plan with hosted Postgres and Auth, suitable for prototyping at this scale. Free projects may pause after one week of inactivity; usage and plan terms can change. Review [Supabase pricing](https://supabase.com/pricing) before relying on it for a public community. The SQL migration can later be moved to a paid Supabase plan or another Postgres host without changing the app's client contract.
