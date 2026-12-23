<div align="center">
  <img src="web/icon.svg" width="96" alt="MyTEAM Revival logo">
  <h1>MyTEAM Revival 2K23</h1>
  <p><strong>A community-built NBA 2K23 MyTEAM companion for your PC and phone.</strong></p>
  <p>
    <a href="https://github.com/costaskk/MyTeam-NBA-2K23-Revival/releases/latest"><img src="https://img.shields.io/github/v/release/costaskk/MyTeam-NBA-2K23-Revival?label=latest%20release" alt="Latest release"></a>
    <a href="https://github.com/costaskk/MyTeam-NBA-2K23-Revival/releases/latest/download/MyTEAM-Revival-2K23-Setup.zip"><img src="https://img.shields.io/badge/download-Windows%20installer-6c5ce7" alt="Download Windows installer"></a>
    <a href="https://myteam-nba-2k23-revival.vercel.app/"><img src="https://img.shields.io/badge/companion-open%20web%20app-43b581" alt="Open web companion"></a>
  </p>
</div>

MyTEAM Revival brings a community collection, desktop NBA 2K23 integration, and a cross-device auction house together. Install the Windows app to connect it to your NBA 2K23 folder, or use the web companion on Android and other devices without installing the game.

## Download and install

1. Download the [latest Windows installer](https://github.com/costaskk/MyTeam-NBA-2K23-Revival/releases/latest/download/MyTEAM-Revival-2K23-Setup.zip).
2. Extract the ZIP, then run `Install-MyTEAM-Revival.ps1` from the extracted folder.
3. Choose the NBA 2K23 folder containing `manifest` and `0A`.
4. Choose an install location and whether to add a desktop shortcut.
5. Launch **MyTEAM Revival 2K23**, then create or sign in to a cloud profile to sync your collection and use the online auction house.

The installer can update an existing installation. It keeps that installation's save and backup folders. The package does not include NBA 2K23 game files.

## Use the companion without NBA 2K23

Open the [MyTEAM Revival web companion](https://myteam-nba-2k23-revival.vercel.app/) in a browser on a phone, tablet or computer. It has the same pages as the Windows app: your club, the collection by season and set, player sheets, your lineup and the Auction House. Cards and live auctions are open to everyone. Create a profile and pick a first star to trade. Use **Add to Home screen** in the browser menu to install it like an app.

Packs, games, rewards and lineup changes happen in the Windows app and show up in the companion. The companion never overwrites progress from the PC.

Profiles keep collection and MT balances in sync across devices. The desktop app can also sync an existing local save to a cloud profile. Review [cloud setup and sync details](CLOUD_SETUP.md).

## Auction house

- List a card you own with a starting bid and a 4, 12, or 24 hour duration.
- Optionally add a Buy Now price up to 100,000 MT. Bid-only auctions can finish above 100,000 MT.
- Enter a maximum bid. The displayed price uses 50 MT steps and your ceiling remains private.
- MT is reserved while you lead and returned if you are outbid. Any unused maximum is returned when the auction closes.
- A listed card is held outside your collection. Buy Now transfers it immediately; the winning sale pays the seller 90% after the 10% fee.

## What it does

- Provides a Windows launcher that connects to the NBA 2K23 install folder you select.
- Includes card collection, lineups, progression, packs, sets, and a desktop auction-house view.
- Syncs cloud profiles and collections across PCs and the web companion.
- Runs the companion as a mobile-friendly progressive web app; it does not need NBA 2K23 installed.

## Missions and reward archive

**Agendas → Open Missions** opens the reward board. Choose an active season for new XP and wins. Each of the eight seasons keeps its own progress alongside the monthly ladder. Review player cards to see how to earn them. Use the group menu for special goals such as the Trophy Case Bird upgrade and the All-Time option pack.

| Path | How to progress |
| --- | --- |
| Crossover | Beat Cole and Harlow, claim their cards and use both for the finale. |
| Galactic | Win five Triple Threat games per team. Collect both conferences for Kevin Garnett. |
| Bracket Busters | Beat 35 featured opponents on All-Star and collect the rewards for Pete Maravich. |
| Trophy Case | Redeem Series 1 players under Tokens, beat their teams in Domination and collect division and conference prizes. |
| Moments | Meet each single-game target with the eligible player. Different targets can be completed in separate games. |
| All-Time | Finish the teams and choose a non-auctionable End Game player. |

The companion shows acquisition hints. Play and claim on Windows. The roster and any existing collections stay intact. The board distinguishes documented goals from offline adaptations. **Revival rules** include custom team challenges, alternate stat goals and substitutes for retired online requirements. Opponents and secondary prizes can differ even when a classic target matches. A manually entered final score cannot supply player stats.

The catalog reserves 972 edition IDs, including Series 1, for reward or token paths. A mixed-source reward reserves just one copy. Before hosting your own auction service, apply the [auction restriction](supabase/migrations/20261222_reward_cards.sql), [cloud claim migration](supabase/migrations/20261222_reward_claims.sql) and [profile migration](supabase/migrations/20261223_v14_profile.sql) after the other market migrations. Run `python tools/build_rewards.py` and `python web/build_assets.py` together when the catalog changes.

Historical references include the [Crossover](https://www.gamepur.com/guides/nba-2k23-how-to-unlock-j-cole-jack-harlow-in-myteam), [Galactic waves](https://www.gamepur.com/guides/nba-2k23-how-to-complete-galactic-conquerors-spotlight-challenges-and-get-98-ovr-kevin-garnett-in-myteam), [college challenges](https://www.gamepur.com/guides/nba-2k23-how-to-complete-bracket-busters-skill-challenges-and-get-98-ovr-pete-maravich), [holiday collection](https://www.gamepur.com/guides/nba-2k23-how-to-complete-happy-holidays-agenda-challenges-and-get-all-rewards-in-myteam), [Embiid objectives](https://www.gamepur.com/guides/nba-2k23-how-to-get-96-ovr-moments-joel-embiid-in-myteam), [Trophy Case](https://www.planetsport.com/basketball/news/nba-2k23-myteam-guide-every-trophy-case-agenda-30-teams), [Bird upgrade](https://www.reddit.com/r/MyTeam/comments/144jjz6) and [collector milestones](https://www.gamepur.com/guides/nba-2k23-all-collector-rewards-in-myteam).

XP and mode rewards draw on the [first season ladder](https://www.videogameschronicle.com/guide/nba-2k23-myteam-season-1-all-rewards-free-packs-and-players/), [season one agendas](https://nba2kw.com/nba-2k23-myteam-new-cards-agendas-challenges-in-season-1), [second season](https://www.gamepur.com/guides/nba-2k23-myteam-season-2-rewards-all-levels-items-and-more), [fifth season](https://www.gamepur.com/guides/nba-2k23-myteam-season-5-rewards-all-levels-items-and-more), [sixth season](https://www.gamepur.com/guides/nba-2k23-myteam-season-6-rewards-all-levels-player-cards-and-more), [seventh season](https://nba2kw.com/nba-2k23-season-7-rewards-level-40-rewards-nba-mascot-invincible-zion-williamson-mycareer-myteam) and [eighth season](https://www.dexerto.com/nba-2k/nba-2k23-season-8-rewards-how-to-make-progress-in-myteam-and-the-city-level-40-rewards-and-more-2195859/).

## Seasonal events

Eleven events come back every year on their own dates: Tip-Off (9 to 23 September), The Long Night (28 to 31 October), Happy Thanksgiving (21 to 30 November), Happy Holidays (13 to 30 December), New Year's Resolution (31 December to 12 January), Lunar New Year (13 to 26 January), Out of Orbit (27 January to 10 February), the All-Star Showcase (11 to 24 February), Bracket Busters (13 to 31 March), the Playoffs (15 April to 18 May) and Heatwave (1 to 18 July).

Each one has agendas that uncover a picture, a currency from every game, an exchange, its own packs and a last prize. Cards that NBA 2K23 only gave away in an event can only be earned while it runs. Missed one? A ticket for 25 tokens opens it for seven days.

The Halloween, Thanksgiving, holiday, Lunar New Year, Out of Orbit, All-Star and Bracket Busters cards follow what was published in 2022 and 2023: [Thanksgiving](https://www.aoeah.com/news/1454--nba-2k23-thanksgiving-event-guide-challenges-rewards-murals--pink-diamonds), [Halloween](https://realsport101.com/article/nba-2k23-myteam-halloween-limited-event), [the festival](https://realsport101.com/article/nba-2k23-myteam-festival-events-rewards), [Out of Orbit](https://www.aoeah.com/news/1696--nba-2k23-out-of-orbit-event-guide-challenges-rewards--tips-to-get-fast), [Bracket Busters](https://www.aoeah.com/news/1901--nba-2k23-bracket-busters-event-guide--challenges-rewards--tips-of-2k23-free-cards-event) and the references above. Tip-Off, New Year, the Playoffs and Heatwave are Revival's own, built around packs of that time. So are all currencies, exchanges and pictures.

## Domination, collection and packs

**Domination** is split into divisions and conferences as in NBA 2K23. Each team you beat gives its reward player. Clearing a division, a conference and all 30 teams gives a better one each time.

**Collection** opens by season, then by set. Missing cards are grey; select one to see every way to get it. Once you own a whole set you can lock it in for its collection reward. Locked cards can no longer be sold.

You can own **one of each** player, jersey, court, ball and logo. A second one opens a comparison of both, with ratings, badges, shoes and boosts, and you choose which goes to quick sale or auction. Badges, shoes and boosts may repeat.

**Packs** come single, deluxe and as boxes of 10 and 20. Each pack page shows its cards, its chances and its lock-in reward. 2K never published a complete table of chances, so the ones shown are Revival's own and are the ones it really uses. Jerseys, courts, balls and logos are cards with levels and come out of packs.

**Lineup → Team name and logo** sets your team name, abbreviation and logo. They replace the Lakers in regular NBA 2K23 games started from Revival.

## Token market and collection rewards

**Tokens** sells the Series 1 rewards by team for 5 to 30 tokens. **Rewards** shows the Trophy Case, collector levels, Series 2 team cards, All-Time rewards and set rewards with what each one still needs. A few 2022 prices are documented; the others follow the same steps by overall.

## Agendas and in-game tracker

The Agendas page now has daily, weekly, and career objectives with stat challenges for points, rebounds, assists, made threes, 25-point games, and double-doubles, alongside game-mode and collection goals. These use the same broad challenge patterns as NBA 2K23 MyTEAM Agendas; the Revival objectives and rewards are its own offline progression.

Choose **Track in game** on up to five daily or weekly objectives, or pin an owned card’s evolution from its profile. The tracker opens by itself with every automatic matchup and shows the score, clock, recent baskets, your players and the open goals that game can move. **Ctrl + Shift + O** or holding **L3 + R3** makes it smaller, hides it and brings it back. Drag it anywhere, it remembers the place. **Settings → Tracker over the game** limits it to the shortcut or turns off the banners. Windowed or borderless mode works best. On Windows 10 (2004) and later the tracker is kept out of screen captures, so it can't disturb the reader. It will not appear in recordings or screenshots either.

A second process reads player stats while you play: points, assists, rebounds, blocks and threes from the arena wall, the scoring strip and the box score. It does the same for your opponent's players. In Clutch Time it also follows the shooter of either team. A basket from behind the four-point line plays its own animation and counts for the four-pointer agendas, not for the three-point ones. NBA 2K23 itself puts three points on its board for such a shot, and nothing outside the game can change that. So from the first four-pointer on, the tracker over the game keeps the real score, marked with what NBA 2K23 shows beside it. The real score decides the game: a win at the horn, a level game and sudden death all go by it, and so do the rewards and agendas. A four-pointer is never counted as a three.

NBA 2K23 marks an opponent with the ball by a grey ring, which is how Revival knows where they shot from. When the pictures are unclear the shot stays a three, for either team. Press Ctrl+Shift+4 during a game to turn the last three into a four-pointer, for either team, or to take one back. The live page in Revival has the same button beside each basket, and the page after the game lets you check every long shot once more.

The tracker reads the scoreboard and visible player totals. Leave the box score visible for a few seconds to refresh more players. A name must match a unique player, and totals need two matching readings. Alerts are provisional until the final game result is processed. Hidden stats, quick changes and hard-to-read text can be missed.

## Controller navigation

Connect a standard gamepad, focus the Windows app and press a button.

| Control | Action |
| --- | --- |
| D-pad or left stick | Move focus |
| Right stick | Scroll the current panel |
| ✕ / ○ | Select or go back |
| L1 / R1 | Switch sections or player tabs |
| L2 / R2 | Turn the pages of a list, otherwise change tabs |
| □ | Open the tracker, and close it again |
| △ | Find a card |
| Options | Focus the section list |
| R3 (press the right stick) | The main action of the page, named in the hints |
| △ in an opening | Reveal all cards, or the green button |
| ○ in an opening | Skip the scene, go to the result, leave |
| □ after an opening | Open another pack |
| △ on an Ascension board | Turn a random card |
| △ in a window | The green button |

The hints show the buttons of a PS5 controller; on an Xbox controller they are A, B, X, Y, LB, RB, LT and RT in the same places. Press ✕ on a text field for the on-screen keyboard. For lists and numbers, press ✕, change the value with the D-pad and press ✕ or ○ to finish. Outside clicks dismiss player details and transaction confirmations.

## Playing with the new collection

A fresh desktop window opens on Home on your primary display. Use **Alt + Enter** or the expand button for fullscreen. The × beside it saves and closes Revival. Closing the launcher stops its tracker and leaves NBA 2K23 running.

Both clients include all **3,284 player editions** with edition-specific ratings, badges, animation names, tendencies, hot zones and artwork links. Remote images need an internet connection. Open **Collection** on the [web companion](https://myteam-nba-2k23-revival.vercel.app/) to browse without signing in. Your own collection and auction actions require a profile.

### In-game lineup and replay cards

Play in **borderless or windowed mode** on Windows. The desktop launcher shows your starters on the right and your opponent on the left. Triple Threat shows the two trios. The center and lower scoreboard stay clear.

- **F8** or **hold L1 + R1 and tap R3** while NBA 2K23 has focus. Dismiss an automatic panel, or cycle starters → reserves → off. Manual panels disappear after 20 seconds. The shortcut works even when you handle game setup yourself.
- Automatic matchups show the lineup during loading. The reader also looks for English lineup and replay labels or replay camera controls when the scoreboard disappears. A unique full name highlights the player on the correct side, including reserves. With no clear match, the panel shows both starting groups. Use the shortcut for short or unlabeled replays.
- Under **Settings → Artwork on this device**, turn **Show both teams’ cards over NBA 2K23** on or off for the next game. Imported edition images take priority. Windows can display the collection’s online thumbnails where available. If a link is blocked or the edition has no image, you still see a team or MyTEAM logo, rating, position and edition.
- Revival draws a click-through layer over the game. It does not change the recorded replay or the game’s camera. The launcher stages small previews of imported images locally for the active session and deletes the temporary presentation file on normal exit. They stay out of profile sync and installers.

### Player artwork and in-game portraits

Open **Settings → Artwork on this device** in the Windows app, or **Account → Artwork on this device** in the companion. Both clients use the exact edition ID to request a thumbnail or full-size image from 2KDB. If the site blocks a request, the Windows app paints the card from your installed game, and the companion keeps the player details. You can retry after reconnecting. **Settings → Card pictures** switches between the original pictures and painted cards.

- For reliable local artwork, choose your own PNG, WebP or JPEG files named by card ID, such as `2362883.jpg`. Select multiple files at once. The limit is 5 MB each. The web companion also recognizes badge names like `acrobat_3.png` and `glove_3.png`.
- Imported images live in browser storage on that device. They stay out of profile sync and release archives. Clearing the app's site data removes those imports.
- **Player pictures from your own game** — A card whose picture does not load shows the player's picture from your NBA 2K23 installation, on the card's colours. About 2,800 of the 3,284 cards have one. The game archives are opened read-only, and no game picture is part of this repository or a release. Cards without one keep the team or MyTEAM logo.
- **Cards inside NBA 2K23** — With NBA2K Hook installed, every player of a matchup shows their card in place of the portrait in the game's menus, rosters and box scores. Turn it off under **Settings → Cards inside NBA 2K23**. Revival writes two files per player to the game's Mods folder, lists them with their checksum, and only ever replaces or removes its own unchanged files. If another mod already has a player's portrait, that file stays and Revival gives the card a number of its own. **Restore original roster** takes the cards out again. Game screens that render a 3D player keep doing that.
- **Player versions** — NBA 2K23 has many players more than once. Open a player and press **Look in NBA 2K23** to see the versions next to the card and pick the one that looks like it. **Settings → Player versions → Check my cards** goes through the cards that are still open.
- The roster builder uses that version's face, hair, body, gear and uniform number. Without a choice it goes by the team in the card's set, then by the closest ratings. It copies head, body and gear data from the selected roster model even when two teams need the same player. Some cards have no exact era in the roster.

### Packs, shoes and badges

1. Claim a free locker starter in **Packs**. Standard packs mix players with consumables. Separate Badge, Premium badges and Shoe Lab packs are also available. Pack mixes, prices and odds are Revival settings.
2. Open **Collection → Consumables**. Pick a shoe colorway, add boosts for different attributes, and build the shoe. Bronze, Silver, Gold and Diamond hold 1, 2, 3 and 5 boosts. Boosts add +1 through +4, capped at 99.
3. Choose an eligible player to equip a shoe. The brand must match or the card must accept any brand. Temporary shoes last 2, 4 or 6 completed games on your lineup. Diamond shoes are permanent. Replacing a shoe removes the old one. The boost changes ratings in NBA 2K23 and the simulator. Each brand now maps to a specific stock shoe model. You can see its model ID in the locker. Revival sets the home and away shoes on your lineup and checks both slots after writing the roster.
4. Open **Player → Badges**. Green double arrows mark available additions and upgrades. Select an arrow to open the locker. Bronze adds a new badge, Silver and Gold advance one level, and Hall of Fame maxes an eligible badge. The same eligibility applies to token purchases. An upgrade belongs to the owned edition in your profile. It does not travel through auctions.

Desktop reads badge textures directly from your selected NBA 2K23 installation on supported WebGL devices. The game archive is opened read-only. The companion references 63 badge images from the public 2KDB pages. Glove and unavailable images use vector emblems. Coach portraits load from the NBA and WNBA when available.

## Card library and animation editor

Open **Collection → Card library → Scan all missing** to fill missing player records. Choose **Owned only** or **Current filters** for a smaller batch. A full scan reads one public 2KDB player page for ratings, badges, tendencies, hot zones, signatures and any published duo boost. The queue runs one request at a time. Pause and start again to skip completed records. A refusal or challenge stops the queue. The launcher can use an existing Python installation with Requests, or its Windows reader when Python or Requests is absent.

- **Hide scanned & reviewed** hides cards with ratings, tendencies and animations, as well as cards explicitly marked reviewed. A **Full scan** also has badge levels and a Triple Threat Style. Scan completion describes source coverage. The animation editor separately flags any unknown code mappings.
- **Scan this card** refreshes a specific edition even if it is marked reviewed. Search by the number on a 2KDB player URL to distinguish identical names and overalls. Rebuild lists accept those URLs or IDs. Ambiguous names stay in the input for review.
- **Export library** saves card data only. **Import saved pages or library** accepts multiple saved player HTML pages or a library JSON file in one selection. Copying individual tabs also works when the card ID is present.
- **Player → Animations** lets you select a style by name or game code. The search button opens a searchable picker. Changes save per edition for your own team and take effect on the next launch. **Reset this card** restores the original settings. Some codes including Very Quick, Very Slow and Marc Gasol’s free throw are inferred. Jermaine Cole uses all six of his native J. Cole signatures. For flagged moves, open **Animations → Match uncertain moves from roster.iff** to preview values from a compatible 2K23 PC roster you trust. This requires a matching name and face with one unambiguous set of codes. Approving the preview changes only that edition on your own team. Some players lack a unique face scan or use a positional template.

Before a game starts, Revival reopens its prepared roster and checks players, ratings, badge levels, tendencies, hot zones, assigned animations and dunk packages on both sides. Game codes can be checked in the file even when the visible animation still needs confirmation in play.

## Courts and balls

Clutch Time uses its own arena and floor. When the five minutes are up, Revival checks the final score by itself. A decided game ends there with a win or loss sequence. A level game goes to sudden death: the next bucket wins, and winning it pays 750 MT and 2 tokens extra. Revival then opens, asks whether to close NBA 2K23 and pays your rewards. Your chosen home court stays saved for regular five-on-five games. After Clutch Time, review the team, clock and score for detected three- and four-point changes. If a shot beyond the four-point line scored only three, mark it once to add the missing point. A scoreboard change alone cannot identify the shooter's position.

The Windows launcher prepares the selected ball for the standard, Spalding, default and playoff slots in regular five-on-five games. The first preparation can take a while. Originals are stored separately under `backup/ball`. Select the official NBA ball and prepare the next matchup to restore them. Keep that folder when updating.

The online auction house and profiles are community services. They do not connect to NBA 2K's online servers. No real-money sales are supported.

## Head to Head

Play your lineup against another owner of the app. Both players need the Windows app, a cloud profile and Steam.

1. Open **Head to Head** and press **Find a match**, or open a room and give a friend its code.
2. Once both are ready, each app writes the same two teams into its own copy of NBA 2K23 and compares them.
3. One PC hosts. The app starts the game there, sets difficulty and quarters and picks both teams.
4. The host opens the Steam overlay (Shift + Tab) and invites the other player with Remote Play Together. A copied invitation link is passed on by the app.
5. The guest joins, moves their controller to the left side, and the host starts the game.
6. The host's app reads the final score. The guest confirms it, and both collect their rewards.

2K closed the servers for NBA 2K23 on 31 December 2024, so two copies of the game cannot connect to each other. The game runs on the host's PC and Steam streams it to the guest. How smooth it feels depends on the host's upload speed. Cards play as printed, without upgrades, training or shoes. Friendly games by code do not change the rating.

## Updating

Check [GitHub Releases](https://github.com/costaskk/MyTeam-NBA-2K23-Revival/releases) for new versions. Download and extract the latest setup ZIP, then run its installer and choose the existing install location. Your save and backup folders stay in place.

## Development

- Desktop application: `app/`
- Windows installer and package builder: `packaging/`
- Web companion: `web/`
- Supabase schema and auction logic: `supabase/migrations/`

Run `node tools/update-card-library.js` from the project root after new scans. It exports the shared card fields to the app's catalog. The companion runs the app's own pages: `python web/build_assets.py` copies scripts, styles, pictures and catalogs from `app/` to `web/` and writes `web/index.html` and `web/sw.js`. Run it after every change in `app/`. Only `web.js`, `web.css`, `sw.in.js`, `badge-links.js`, the manifest and the icon are written by hand in `web/`. Run `node tools/verify_web.js` and `node tools/verify_cloud.js` with Playwright and PostgreSQL 16 to check companion, app and database together. Run `python tools/verify_collection.py` with Python Playwright and Chromium for the offline UI and inventory checks. Write the player-facing changes in `packaging/notes/vX.Y.Z.md`. The workflow also includes the commit history since the preceding version. Review and commit both catalogs with the new `packaging/VERSION` on main. The release workflow builds the Windows installer and attaches it to the new tag. Local scans are private until the maintainer publishes a catalog update.

Run `node tools/verify_app.js` and `node tools/verify_events.js` for a whole Clutch Time game and for the events, token market and rewards. `tools/simstats.ps1` checks the live stats reader.

Run `python tools/verify_matchups.py` with Playwright, Chromium and the launcher's original roster backup to exercise all modes offline.

Found a problem or have an idea? [Open an issue](https://github.com/costaskk/MyTeam-NBA-2K23-Revival/issues).
