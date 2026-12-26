# MyTEAM Revival 2K23: handoff

Last updated 26 December 2026. Everything needed to continue this project with another AI or by hand.

## Goal
NBA 2K23's servers closed on 31 December 2024, which removed MyTEAM. The owner (PC, Steam, Windows 11) wants it back offline: their collection, sets, pack opening, playable modes, real cards playable in the game, and an earnable currency to buy packs. No real money anywhere.

## Status
| Part | State |
|---|---|
| Launcher, collection, sets, packs, market, agendas, MT and tokens | Working, tested in Chrome |
| Modes: Domination in three tiers, Legends Domination, Limited, timed events, Boss games | Working as a live simulation and as games in NBA 2K23 |
| Triple Threat and Clutch Time inside NBA 2K23 | Triple Threat ran on the owner's PC on 18 December 2026 up to the sixth pick (Yao Ming, listed as "Ming Yao"). Fixed since. Reading the Blacktop board and result, and all of Clutch Time, are **not yet seen in the real game** |
| Real packs in rotation, opening animations, cutscenes, the game's own sounds | Working, tested in Chrome |
| Sending a lineup into NBA 2K23 | Works: on 18 December 2026 the owner played a full game with the lineup on the Lakers. Voices, portraits, gear and player cards were still the old Lakers', so whole player records are now swapped in. Seen in the game the same day: the right starters, names, ratings and portraits. The owner confirmed everything correct |
| Opponents | Every 5-on-5 mode now writes 13 real cards for the opponent too. Tested on 15 matchups: no duplicates, no broken IDs |
| Straight into the game, score and box score read from the screen | `auto.ps1`. Menus, keys and layouts were learnt in the real game; the steps pass against a simulated game. Ran on the owner's PC on 18 December 2026: 83-25 with 13 box score rows |
| Card art and exact stats from 2KDB | 2KDB's Cloudflare answers the launcher with a challenge (HTTP 403), so automatic loading is off. Do not disguise the launcher to get past it. The owner copies a set or card page and pastes it into the launcher; tested with sample pages |
| Old collection | Not recoverable from disk (see below). Rebuilt by hand on the Rebuild page |
| Windows | Starts and saves on the owner's PC |
| Duos change overall and gem | Built. The new overall comes from `ovr.js` (mean error about 1 point) unless a 2KDB page with the duo switch on was pasted |
| Evolutions | 139 cards: Starters, Shades Of, Glitched, Domination rewards, Playoffs. Playoffs levels are the released ones, most stat goals are ours |
| Exit prompt after a game | Built, tested against a fake game only |
| Jersey, home court, ball, logo | Built (`look.js`, `look_ui.js`, `ball.js`). Checked in the files, **not yet seen in the game** |
| Head coaches | 103 coaches, eight systems, bonuses by gem. Applied in the launcher and written into the ratings |
| Batch add | Rebuild page: filter, then "Add all matching cards" |

## Added 26 December 2026: prize balls, team ornaments, 181 painted balls (v1.16.0)
Tested in a browser. How the painted balls look on the court is **not yet seen in the game**.
- **`app/prize-balls.js`** (`Pb`): state `S.pb = {own, g (games per ball), on, open (broken, unpaid), pick, n, free, c (claimed collections), wf (winter challenges)}`. `Pb.played(x)` runs after every game, `Pb.next()` opens what is broken and then asks for the next ball, `preview()` waits for it. `Pb.on()` wins over the ball chosen on the look page. Chances are in `ODDS`, contents in `table(i)`, collections in `COL`. `{ball:'diamond'}` and `{pb:'rv_elf'}` are prizes for `payPrize`. `LOCK` balls never lie in packs or the store.
- **`app/ball-data.js`** describes the painted balls (`BALLDEF`), **`app/ball-paint.js`** paints them onto the shape of the game's ball (`app/ball-mesh.js`), **`app/ball-3d.js`** draws and breaks them with WebGL. Without WebGL the scene uses the pictures. New ball: a line in `ball-data.js`, then `node tools/art/balls.js <name>`.
- **In the game**: `ball-worker.js` paints the ball and `BallPaint.into` writes it over the color picture of `gemball_default` or `default`, then `Ball.build` fits it into the slots as before.
- **Styles**: ball rules of the Trophy Case are now bound to `.tc-a`, because they also hit every `.k-ball` card.
- **On record and ours**: see the head of `prize-balls.js`. The server needs no new SQL.
- **Tests**: `node tools/verify_balls.js [data|play|winter|file]`. `verify_binder.js` takes parts too. `verify_layout.js`, `verify_matchups.py` and `verify_versions.js` need the machine for themselves.

## Added 26 December 2026: Beyond Level 40, Series 2 Domination, one set of window buttons (v1.15.0)
Tested in a browser with a pretend launcher. Not yet seen in a real game or in a real Edge window.
- **`app/beyond.js`** (`Beyond`): Season 3 only. Groups in `G`, progress in `S.by` (`<group>_<agenda>`, `g<group>` when paid), which never resets. `S.n.beyond` is what Shawn Kemp's rule reads. Event Cards sit in `S.evc[event]`. `Beyond.need(r)` tells the collection rules how many are wanted. `Beyond.played(x)` counts a game for both.
- **`app/series2.js`** (`Dom2`, mode `dom2`): open from Season 5 and outside a career. `S.d2[team]` is the card it gave, `S.d2.all` the prize for thirty. Counts as Domination in agendas, never in the 270 stars.
- **`app/card-teams.js`**: team of the cards whose data names none. `Take.teamOf(c)` reads it.
- **`app/desktop.js`**: the top right corner belongs to the window. `#window-tools` sits at the foot of the menu, the exit button shows only without a title bar.
- **Results with one star** (`fin.one` in `app/match.js` and `app/stage.ps1`).
- **SQL**: `20261228_beyond.sql`, made by `tools/build_rewards.py`. The owner runs it after `20261227_trophy_case.sql`.
- **Tests**: `node tools/verify_career.js beyond`, `node tools/verify_reveal.js`, window buttons in `tools/verify_layout.js`.

## Added 26 December 2026: career, Trophy Case, Exchange, 40 levels (v1.14.0)
Tested in a browser with a pretend launcher. Not yet seen in a real game.
- **The clock**: every page asks `nowD()`/`NOW()` (`app/app.js`), never `Date` itself. `S.career = { s: club day on r, r: real day number, pace, seen }` moves it. `carD()` is the day since 9 September 2022. `AV()` are the cards that are out: use it wherever cards are drawn, sold or shown as opponents.
- **`app/career.js`** (`Car`): release day of every card (`REL`, `PO`, `EXTRA`, `EDGE`, `ATS`), the shelf of the store, jumps, season opening, the page. `Car.shut(id)` hides rewards of a later season.
- **Two clubs**: `GET/POST /api/club?k=main|career` in the launcher keeps `save/club_main.json` and `club_career.json`, with the one before as `.old.json`. `Car.start` and `Car.turn` park the club that plays, save the other as the state and reload. `off()` in `app/cloud.js` stops every sync during a career.
- **`app/levels.js`** (`Lv`): 40 rewards for nine seasons in one line each (`L`), claimed as `S.per.s.got.v<n>`. Season XP has the scale of 2K (`XF = 8` for goals made before). `S.per.s.v = 2` marks a season already moved over. The club level (`S.xp`) kept the small scale.
- **`app/trophy.js`** (`Tc`): `S.tc = { own, n, ex, pk, opt, ws }`. `S.n.tc<team>` counts the trophies and is what the reward rule (`kind: tc<team>`) reads. `Tc.played(x)` counts a game. Prize keys `tx` (ticket) and `tp` (pack).
- **`app/exchange.js`** (`Xch`): `S.xch = { in, n, v }`. `list()` builds what is open now, `drop(card)` finds a slot for a card.
- **Evolutions** (`app/live.js`): `S.evo[id].p` has the chosen bonuses by level (`PATH`). A level may have two goals, one is enough. Counter `two` is two-pointers.
- **Collector levels**: `Prizes.TRK`, claimed in `S.colv`.
- **SQL**: `20261227_trophy_case.sql`. The owner runs it.
- **Tests**: `node tools/verify_career.js [career pages levels trophy exchange evolution collector]`.

## Added 26 December 2026: first team, option packs, agendas, art (v1.13.0)
Tested in a browser with a pretend launcher. Not yet seen in a real game.
- **`app/start.js`** (`Begin`): the first minutes (`S.begin.step`, 9 = done) and the Starter agendas. `starter()` in `app/app.js` opens it. `A.start({dataset:{id}})` is the short way in for tests. `Begin.is(id)` is a starter, `choices()` how many more may be picked.
- **`app/option.js`** (`Opt`): `S.opts = [{ t, ids, n, seen }]`. `ids` are card ids, `badge:4:<i>` or looks, `n` is how many are kept, `seen` skips the wrapper. New option pack: `Opt.add({ t, ids, n })`, then `Opt.open(index)`. Prize keys `hof: n` and `trophy: 1` make one. What is kept is not for auction.
- **`app/life.js`** (`Life`): Lifetime groups (`GR`), season agendas (`SG`, `crew(season)`), more agendas for the events (`FX`). `Life.played(x)` counts a finished game. Steps are paid by `Life.take(key)`.
- **`app/stars.js`** (`Star`): limited events and the Bracket Busters tabs. **`app/community.js`** (`Comm`): Locker Codes and the pack vote.
- **Not for auction**: `holdPack(id, na)` keeps a pack from an agenda under its id with a trailing `!`; `payPrize(r, 1)` does the same for a prize. Prizes of modes call it without the 1.
- **`app/real-art.js`** (`Real`): `s_` scene and `w_` lettering make the whole picture of a set (`Real.full`), `k_` are launch pictures (`Real.shots`, `Real.shot`). `tools/set_art.js` draws both; no photo or logo is in them. Lists `SC` and `KA` must name every file.
- **A prize that names a card** (`{ card: 'K…' }`) may be an id or a card in `payPrize`.
- **SQL**: `20261226_events_starters.sql` (made by `tools/build_rewards.py`) has the rules for the new reward cards. The owner runs it.
- CSS class names are shared by all style sheets. `r3` of the badge scene once hid the badge symbols of the option packs: look for a name before you use it.
- **Tests**: `node tools/verify_modes.js start life stars option`.

## Added 25 December 2026: Exhibitions (v1.12.0)
Tested in a browser with a pretend launcher. No part of it needs the game.
- **`app/exhib.js`** (`Exhib`): `season(s, mon)` builds nine missions (one per tier in `T9`) from `PLAN` (which job), `ASK` (requirements) and `PAY` (rewards); `weekly(week, season)` three more from the jobs the season does not use. State is `S.exh = { done: { key: 1 }, run: [{ k, ids, at, end, m }] }`. The mission is copied into the run (`m`), so it still pays after its season has ended. Keys: `s<month>-<n>`, `w<week>-<n>`.
- `fill(m)` finds the cheapest cards for all slots (augmenting paths), `send` and `claim` save before anything moves on the screen.
- **Cards that are away**: `Exhib.away(id)` is true only until the time is up. `atHome()` in `app/app.js` replaces `owned()` wherever a lineup is built; `lock()` guards the actions that change or sell a card; `tidy()` (with every `hud()`) takes a card that is away out of any lineup. A new action that changes a card belongs in `guard()`.
- **`app/globe.js`** (`Globe`): the globe on a plain canvas, with routes and pins. The mesh is `app/globe-mesh.js`, made by `tools/globe.mjs` from Natural Earth outlines (public domain). `look/fx/globe.webp` is a picture of it.
- `g:five:<level>` is a held pack with five boosts of one level.
- On record: see the table in the README. The menu, slots, pins and texts come from the game's own menu file, looked at on the owner's PC; nothing was copied. The background picture of the menu is read live from the installed game. The owner's video could only be seen as stills (a pack with five Gold +3 boosts).
- **Test**: `node tools/verify_modes.js exhib`.

## Added 25 December 2026: ball drop, grading box, marks on cards (v1.12.0)
- **`app/board.js`** (`Pach`): the nine boards (`build(size, layout)`), the ball's physics (`drop`, 120 steps a second, result fixed by release point and wheel angles), the lamps, and the pictures. No page code in it, so Node can load it. **After any change to physics or layouts run `node tools/pachinko.js` and copy its table to `Pach.ODDS`**, which picks the best pocket and is shown on the page.
- **`app/rooftop.js`** (`Roof`): `drop()` works out, pays and saves one ball before it is shown, `play()` only shows it. Lamps are in `S.roof.lamps`, new every season. Prizes come from `Rot.pach(board)` in `app/rotation.js`.
- **Sounds of the game**: `Snd.play('game/<name>', { alt })` asks `GET /api/gamesound?n=<name>`, which reads `myteam-<name>_01.RESA` out of `myteam_audio.iff`. Nothing is copied to disk. `alt` is the bundled sound for the website or without the game. Their loudness is in `GAIN` in rooftop.js.
- **`app/unbox.js`** (`Unbox`): the box, sleeves and slabs of a graded order. Grades are saved before it opens.
- **`app/marks.js`** (`Mark`): what each copy is. `S.mk[id]` has a word per copy (`b` bought, `n` not for auction, `h` Holo, then the grade), the kept copy first. `add(c, 'n')` is a reward and rolls for a Holo itself, packs pass 1 as third argument because they rolled already. The online profile counts copies only, `Mark.merge` keeps the marks right around it. Foil and stickers are made by `tools/art/marks.py`.
- On record: the stickers, their place, their three versions (Single Player Only is not used here), Holos from packs and rewards, the layout of the box and the row, the words for 7 and 8. Ours: all chances, prices, worth, the other words, what wheels and cup do. Two videos the owner sent could only be seen as still pictures.

## Added 25 December 2026: modes, wheel, Badge Lab, new Play page (v1.11.0)
Tested in a browser with a pretend launcher. Not yet seen in a real game.
- **`More`** (in `app/app.js`): a mode in its own file registers `More[key] = { n, color, page, size, ql, lv, setup, team, line, block, finish, after, fin, sub, strip }`. `setup`, `preview`, `gameJob`, `ingame`, `finish`, `levelOf`, `qlOf`, `Match` and `ruleStrip` ask it first. `G.raw` is my squad before `onFloor`. `record()` keeps stats only for owned cards.
- **`app/challenges.js`** (`Chal`, key `sk`, id in `m.c`): goals are `[who, stat, number]`, read from the box score. No player stats read = not claimed; the manual score form has a checkbox. `from` = documented source, without it the challenge is ours. Dunks and post baskets are not in the box score, two-point baskets stand in (`near`).
- **`app/draft.js`** (`S.draft`, `S.dt` tickets, `S.dtw` week of the free one), **`app/rooftop.js`** (`S.roof`), **`app/wheel.js`** (`S.wheel`, one count for Clutch Time and one for the login). Prizes are decided and saved before the animation. Odds, prizes and the length of a Draft run are ours; 2K never published them.
- **`app/badge-lab.js`** (`BadgeLab`): eligibility still comes from `Gear.can` / `Gear.allowed`. `apply` pays and saves, `scene` only shows.
- **`app/hub.js`** (`Hub`): the stage of the Play page (`Hub.modes`), the quick menu (`A.hub`, Options), rumble (`S.rumble`). `gamepad.js` remembers the cursor per page (`mem`).
- **Limited**: `limT()` is always open until Monday. Changing the order of `LRULE` before the current week's index changes the running week. `need` is one `[count, text, test, ownOnly]` or a list of them (`needsOf`); `ownOnly` (graded cards) is not asked of rivals. Rules by draft year, pick or country use `hist(c)`, `decade`, `abroad`, `drafted`, `lateOne` from `app/history.js` (generated, see `tools/build_history.py`; hand corrections are in `SET`, `ABROAD`, `HOME`). **Clutch Time**: `ctTier()` is `S.ct.full`, at most 9.
- **Test**: `node tools/verify_modes.js [rules chance roof draft chal badges stage]`.

## Added 24 December 2026: collection rewards, Takeover, the Vault (v1.10.0)
Tested in a browser with a pretend launcher and on a local Postgres. Not yet seen after a real game.
- **`tools/build_rewards.py`**: `later` holds the rules added in v1.10.0 and goes only into `20261224_collection_rewards.sql`; the older SQL files are written from `base` and must stay byte for byte. `club` (franchise of a Takeover captain) is for the app only.
- **`app/collect.js`** (`Collect`): the Collection rewards tab, one entry per source set with steps where a set has several rewards. `Collect.can` = all cards owned; `claim` locks in and takes every reward that is due; `show` is the ceremony, also used by `Missions.grant` for Trophy Case and Series 2.
- **`app/takeover.js`** (`Take`): `Take.of(week)` rotates over the 35 captains without an event, anchored at `LS0`. Goals are functions over one finished game, fed by `record()` (`Take.box`) and `finish()` (`Take.finish`). `S.take` is written only when something happens. A finished agenda sets `Missions.progress()[id] = 1`, which is also what the server's `takeover` rule asks for. NBA 2K23's box score has no dunks or fast breaks: two-pointers and points stand in.
- **`app/vault.js`** (`Vault`): `S.vault` = wait (tries), q (mode of each), m (misses), n (opened), sure (Vaults won before v1.10.0), v 2. `Vault.row(mode, week)` is the row of six, weights add up to 100. `Vault.roll()` decides and saves before the animation starts. The door is drawn (SVG), no picture of the game.
- **Sources**: the odds are counts by players, not official. The Takeover agendas on record are in `REAL`, with lighter numbers.
- **Reward cards** may only come from `Vault`, `takeSet()` (Limited) and the `take` shelf in `seasons.js`. `tools/verify_rewards.js` draws from every pack and pool and fails on any other.
- Profiles on a server without the new SQL keep these cards on the device, the sync tries them again each time.

## Added 23 December 2026: Head to Head (v1.7.0)
- **Why this way**: two copies of NBA 2K23 only ever met through 2K's servers, closed since 31 December 2024, and the game has no LAN mode. Steam lists it with Remote Play Together and same-screen versus. So the app pairs two players and prepares both games; the game runs on one PC and the other player joins over Steam.
- **Server** (`supabase/migrations/20261223_versus.sql`): `versus_poll`, `versus_join(team, code, tz)`, `versus_act(action, match, data)`, `versus_board`. States: found, setup, playing, review, done, void. Tables are closed; every step runs under one advisory lock. Lineups are checked against the online collection. Only Steam Remote Play links pass.
- **App** (`app/versus.js`, mode key `on`): `match()` turns the server's view into one description that is the same on both PCs, `jobs()` into the two teams. Only what both PCs know goes in: printed ratings, duos, stock versions (`Versions.apply(c, true)`), a fixed fill-up to 13. The guest writes the same file, so either can host. `Patch.sheet` reads both teams back and both apps compare its hash.
- `Patch.build` takes lists for `look` and `team` now. The spare logo file holds one logo, so an own logo shows only for the host.
- **Auto-player**: `Wait-Guest` in `auto.ps1`. After both teams are set it presses nothing, says who to invite, hands a copied Steam link to the app (`St.invite`) and goes on when the score board appears. The owner starts the game.
- **Result**: the host's app sends it after its own result page, again until the server has it. The guest confirms, or it stands after ten minutes. The guest is paid once per match (`mtr.vs.paid`).
- **Steam's link** (v1.7.1): found in Steam's own files and by asking the address: `https://s.team/remoteplay/connect/X` answers with a redirect to `https://store.steampowered.com/steamlink/connect/X`. `steam()` in `versus.js` turns the second form into the first, the only one the service takes.
- The website leaves the mode out.
- **Tests**: `python tools/verify_profile.py` (rules), `node tools/verify_versus.js` (two apps), `tools/simgame.ps1 -Mode guest`, `node tools/verify_twoteams.js <roster>` (a real roster file, in memory).
- **Not yet tried**: two real PCs and how the team menu shows two controllers.

## Added 23 December 2026: cursor, sounds, shortcuts (v1.6.1)
- **Cursor** (`app/gamepad.js`): the board preview on the page is `inert`. A turned card used to leave the list of targets, and the cursor fell back to the first card. Now `.ac.lift` keeps it, and `current()` moves to the nearest card. `data-start` marks where a screen begins.
- **Shortcuts**: a button says `data-pad="t|s|o|r3|l1|r2"`. `shortcuts(root)` adds the rest: other buttons of an opening, the green button of a window, the main action of a page (`MAIN`, in that order). Buttons that spend MT or tokens without a question, and those in `HEAVY`, never get one. `mark()` puts the picture on the button. A window ignores shortcuts for its first half second.
- **Ways out**: `Show.exit()` for circle and Escape: skip the scene, press the `data-pad="o"` button, or call `Show.leave`. `Show.quick` turns all cards at once without scenes. Cards are paid before the opening starts, so nothing is lost.
- **Sounds** (`Snd` in `app/packs.js`): `app/sound-gains.js` is written by `tools/art/sndgain.py` (needs ffmpeg), run it again after adding a sound. One limiter for everything; `Snd.warm` loads ahead. `ascension-card-flip-with-pop` holds the pop and, 0.4 s later, the flip. `ascension-radio-tower-tier` starts with 0.93 s of silence. The launcher starts Edge with `--autoplay-policy=no-user-gesture-required`, because a controller press does not count as a click.
- **Box names** are measured (`fit` in `app/studio.js`), not guessed from their length.
- **`tools/verify_controller.js`** checks all of this with animations on.

## Added 24 December 2026: real logos, collection states, animations (v1.9.0)
- **`app/real-art.js`** (`Real`): which set, pack, event and prize ball has a real picture in `app/look/real/` (`l_` logos, `p_` wrappers, `i_` icons). A set without a logo gets `Real.edge`: the strip with the wordmark from the right edge of its own card picture, turned upright, only once that picture has loaded. Sources are in `docs/ART_SOURCES.md`.
- **`wrapArt`** (`app/packs.js`): the real wrapper if there is one, else a built one. `SAYS` holds the number of cards printed on a picture; a different number is laid over it.
- **Collection states** (`app/binder.js`): `st-none`, `st-some`, `st-full`. `Binder.cheer()` shows the celebration after a page change. What was celebrated is in `localStorage` `mt.cheer`, per device and profile. It must stay out of `S`: any extra field there looks like new progress to the cloud sync.
- **`app/finish.js`, `app/finish.css`** load last: page build-up (`#main.deal`), moving icons, counting MT, tiles that lean, opening effects. `html.away` pauses all of it in the background; `calm()` and `prefers-reduced-motion` switch it off.
- **Cloud sync** (`pushSave`): after an upload, only what the server did not credit stays on this device (`economyDelta(d.save, before)`). Before, a lower balance from another device was overwritten with the old one. Test in `tools/verify_cloud.js`: "what another PC spent and sold stays gone".
- Not seen here: the wordmark strips with real 2KDB pictures. They were tested with a stand-in picture.
- `tools/verify_matchups.py` needs `backup/roster_original.iff`; `tools/old/roster_original.iff` works. It takes several minutes.

## Added 24 December 2026: any Windows PC (v1.8.0)
- `app/pc.ps1` holds everything that differs between PCs: Steam libraries (`libraryfolders.vdf`, `appmanifest_1919590.acf`), the game's language and build, browsers, text recognition, write access and the list behind `GET /api/check` (Settings, This PC). Loaded by `launcher.ps1` and by the installer. It only looks.
- `POST /api/game` accepts a file in the folder, a Steam library, or an empty text (search again).
- Port: 2323, then up to 2335 if something else answers there. Supabase redirects and browser storage are tied to 2323, so another port means a new sign-in.
- All path commands use `-LiteralPath`: square brackets are allowed in folder names.
- Reader: positions are fractions of a 16:9 picture. `Get-Views` lists where that picture can sit in another shape (middle, whole window, end) and `Step-View` keeps the one that is recognised, separately for menus and play. `auto_status.json` passes the view on to `live-stats.ps1` (`[Win]::View`, `[Cam]::View`). On 16:9 there is one view and nothing changes.
- `Read-Rows`: second attempt when the board is there but text recognition dropped a score. A row counts only if it is read the same twice.
- Tests: `tools/verify_windows.ps1` (installer, launcher in five regional settings, taken port, tracker, twelve screen sizes; runs on windows-2022 and windows-2025 through `check-windows.yml`) and `tools/verify_screens.ps1` (saved pictures of the real game at other sizes). 14 real pictures read the same at 1600x900, 1920x1080, 2560x1440, 3840x2160, 3440x1440 and 1920x1200, bars added for the last two.
- Not tried: NBA 2K23 itself on an ultrawide or 16:10 screen.

## Added 23 December 2026: Ascension boards, PS5 buttons (v1.6.0)
- **What is known of the original** comes from public still pictures of videos the owner named and of about 150 others: boards of 3x3, 6x6 and 9x9 cards, six foul cells, picks puck, multiplier slot, opened cards leave gaps, the purple +1 corner, card kinds and their wording, the grand prize card. The videos themselves were not watched. **Not known**: how many cards of each kind a board had, and what six fouls did.
- **`app/ascension.js`**: `ascBoard(level)` holds the mix (own choice; 3 ways up on level 1, 6 on level 2, one grand prize on level 3). `S.asc` = v 2, p picks, lv level 0-2, b board, op opened, x waiting multiplier, f fouls, n finished towers, won prizes. `ascMove` turns saves of the five-floor version into this. `Asc.pay` pays and saves before anything moves on screen. MT amounts are five times the original's, to fit this app's prices. Turning cards at random takes about 35 picks to the grand prize.
- **Six fouls** end the visit and take the waiting multiplier; picks, level and prizes stay (own choice).
- **Grand prizes** `ASCG`: B.J. Armstrong, Ben Wallace, Josh Smith, Grant Hill, Monta Ellis, Isiah Thomas, Baron Davis. C.J. McCollum of Season 7 is left out because the online rules give that card for wins.
- **Free packs** have keys `g:badge|shoe|boost|arena:1..3` in `S.held` (`Gear.held`). `heldP` and `heldArt` read them; more than four kinds of earned packs fold into one window.
- **Picks** also come from the first win of the day (3), beside the older ways.
- **`PadIcon(k)`** in `app/gamepad.js` draws the PS5 buttons as SVG; styles `.ps` in `app/events.css`.
- **Tracker button**: Square, the page button and Ctrl+Shift+O inside the app send `{toggle:true}` to `/api/overlay`. The launcher writes `toggle` to `save/overlay-show`; the tracker shows or hides itself, writes `shown` to `overlay_state.json`, then deletes the signal, and the launcher answers `open`. In the game Square is not used, because it shoots there: L3 + R3 or Ctrl+Shift+O.
- **`tools/verify_ascension.js`** checks all of this; `tools/verify_overlay.ps1` checks the tracker button on Windows.


## Added 23 December 2026: layout pass (v1.5.2)
- The owner's screenshot of Home shows that the 2KDB pictures **do load** in the app window on their PC.
- The rules are at the end of `app/events.css` ("nothing cut off"). `--padh` is the height of the controller hint strip: 40px with `using-pad`, else 0. The body grid gets a third row for it, so nothing needs its own space at the bottom.
- A box that scrolls needs inner room for the focus ring (about 7px), for example negative margin plus padding as on `#top nav`.
- The home page has a compact form below 920px of window height. `.more-l` and `.more-r` (set in `shell.js`) fade sideways lists.
- Clutch Time uses `mural_e`. The game has six menu murals (a to f) and no picture made for Clutch Time.
- **Test**: `node tools/verify_layout.js [folder for pictures]` opens every page and tab at three sizes and reports cut rings, texts and pictures.

## Added 23 December 2026: original pictures and player versions (v1.5.1)
- **Pictures**: `mt.cardArt` is `web` by default (2KDB links in `<img>`), `GameArt.missing` paints a card only when both links failed. On 23 December `img.2kdb.net` answered a plain request and a headless browser on the owner's PC with a Cloudflare challenge; whether the owner's own Edge window is let through has to be seen there. Do not get around it.
- **`app/versions.js`**: `find(card)` gives the roster record: the owner's choice (`mt.versions`), then `ART` (seen on the card itself), then the team in the set or on a page the owner scanned (`mt.cardTeams`). `apply` sets `look`, `r`, `f` and `j` for the roster writer. Add further known pictures to `ART` as `id:[face,team]`.
- **Picture numbers**: only a record's first number is safe. The second and the face number often belong to another player (`GameArt.own`).
- **Test**: `node tools/verify_versions.js`.

## Added 23 December 2026: loading and result screens, original Domination, binder, studio (v1.4.0)
Tested in a browser, against the real SQL in a local Postgres and against pretend screens. **Not yet seen in a running NBA 2K23 game**: the loading and result screens, the own team name and the own logo.
- **`app/match.js`** describes a matchup once (mode, rules, prize, lineups). `app/loader.ps1` shows it over the game from the first menu to tip-off; `app/stage.ps1` shows the result, for Domination with a star that fills to one, two or three. Leaving the result closes NBA 2K23 and brings Revival's result page to the front.
- **`app/domination.js`** (`Dom`): divisions, conferences, tiers and their reward players.
- **`app/team.js`, `app/logo.js`, `app/logo-worker.js`**: own name, abbreviation and logo, written into the roster and the logo file, originals kept in `backup`.
- **`app/binder.js`** seasons, sets, missing cards and ways to get them. **`app/keep.js`** one of each, the comparison, locking in (`S.locked`). **`app/looks.js`** jerseys, courts, balls and logos as cards; NBA 2K23 keeps no level for them, so the levels are Revival's.
- **`app/shoes.js`** the game's model numbers, names and colourways. A saved shoe is `shoe:level:index`; new shoes only go at the end of the list. `app/game-pics.js` asks the launcher for a picture out of the installed game; it stays in the window's memory and is never written or uploaded.
- **`app/studio.js`, `studio.css`**: the opening. Room with the MT sign and the set's ribbon, hexagon supply cards (`Studio.supply`), the tray box of 10 or 20 (`Studio.box`), the arena screen with the hints (`Studio.jumbo`). Drawn after public stills of real openings; no video could be played while building it.
- **Online profile**: `cloud.js` sends `econ` (what changed since the last sync). `supabase/migrations/20261223_v14_profile.sql` accepts it, knows the Domination goals and repairs `save_my_card_data`, which called a function that does not exist. **Must be run on the live project once**, see CLOUD_SETUP.md.
- **Tests**: `node tools/verify_binder.js`, `python tools/verify_profile.py`, `node tools/verify_cloud.js`.

## Added 23 December 2026: live stats, four-pointers, events, rewards (v1.3.0)
Tested with recorded and pretend screens and in a browser. **Not yet seen in a running NBA 2K23 game**: the arena wall and shooter reading at full speed.
- **`app/live-stats.ps1`** is a second hidden process started by `auto.ps1`. It reads the picture of the game's window (arena wall by letter shapes, the shooter's marker against the four-point line) and writes `save/auto_stats.json`; `auto.ps1` merges it into its status. NBA 2K23 scores a shot from behind the four-point line as 3. `fours` and `fp` count them, `tp` never includes them.
- **Opponents (v1.3.2)**: `Spot.LookFoe` finds the neutral grey ring under the opponent with the ball (vote over ellipse sizes, then a fit; there must be court around and inside it). `Lookout.Foe` keeps those looks, `Trail.JudgeFoe` uses the last 1.3 s before the ring left the shooter and wants 75 % agreement, otherwise the shot stays a three. `Read-Tag` reads the surname under the ring; if the scoring strip names somebody else, a four is withdrawn. `Behind` fits a line through the green hits and asks on which side of it the feet are, for both teams. The job carries `foes` (id, n); stats are in `St.rivals` and `St.foe`, beside `St.players` and `St.team`. Agendas and records use only my team. Ring checked on pictures of real games whose floor was missing and on those rings laid over a real Clutch Time court, not yet in a real Clutch Time game.
- **Real score (v1.3.1)**: `St.home`/`St.away` in `auto.ps1` stay what the game shows, because every check compares them with pictures of the game. `Book` holds each basket by number with its verdict, `Fix` the owner's corrections, `Get-True` adds one point per four. The horn, sudden death and `St.result` use `Get-True`. `Get-Out` builds `auto_status.json`: `home`/`away`, feed, run and player points are the real ones, `board` is what NBA 2K23 shows. `Test-Unjudged`/`Wait-Shots` hold a decision for up to five seconds while the second process still judges a shot. A restarted reader gets `shots`, `plays` and the board's score in its job. Corrections arrive through `save/auto_fix.json` (`POST /api/four`, or Ctrl+Shift+4 in `overlay.ps1`). After the game `withFours` takes fours out of the threes in the box score and adds their point; `G.fours` = `{ n, by }`.
- **`app/seasons.js`** (`Fest`): events by date, state in `S.per['f_' + k]`, ticket in `S.replay`. `src: 1` marks a documented event, `src: 0` one of Revival's own. `Fest.shut(id)` closes event cards outside their days, `Fest.box` and `Fest.finish` count a game.
- **`app/prizes.js`** (`Prizes`): the Rewards page and the Series 1 shelves of the token market. `price`, `event` and `task` in `reward-cards.js` come from `tools/build_rewards.py`. They are not in the SQL files, which must stay as deployed.
- **One picture per card**: `app/game-art.js` paints a card for both the app and NBA 2K23. `app/badge-view.js` reads the game's badge pictures (BC7) and tints them by level.
- **Pages as tabs**: mark parts of a page with `data-pane="Name"` and `Shell.panes()` makes the tabs (`data-dot` for a count). `Shell.fit()` and `Shell.pager()` page a list to the window. Scroll bars are hidden everywhere; `#goes-on` shows that a page continues. `--z` in `events.css` scales the interface with the window.
- **Controller**: LT and RT press the first `.pager` in reach, otherwise the next tab.
- **Tests**: `tools/simstats.ps1`, `node tools/verify_events.js`.

## Added 22 December 2026: live tracker, Clutch Time ending, app frame
Tested with recorded and pretend screens, in a browser with a pretend launcher, and drawn on the owner's Windows PC. **Not yet seen in a running NBA 2K23 game**: the horn, sudden death, the closing sequence and the scoring strip.
- **`auto_status.json`** has new fields: `mode`, `ct` {phase: play, crunch, buzzer, sudden, over; left; sd}, `feed` (last 8 baskets), `run`, `hot`, `result` {win, home, away, sudden}. A job with `sd: true` continues in sudden death after a reader restart.
- **The horn** (`Step-Clutch`, `Test-Horn`, `Confirm-Clutch` in `auto.ps1`): when the clock ran out or stayed away after its last seconds, the reader pauses and needs two equal header readings, which beat the board. Decided: result. Level: it closes the pause menu and waits for the next change of score. Too early: it plays on.
- **The scoreboard is read by its digit shapes** (`Eye.Read`, `Read-Cell`, `Read-Bug`, shapes in `app/board.txt`: `b` = board, `h` = head of the pause menu). Windows' text recognition drops digits that stand alone, so before v1.1.0 the board was hardly ever read on the owner's PC and the quarter in the pause menu never was. The shapes come from eight saved pictures (scores 6 to 21, all ten digits, only one 7). Text recognition still fills in what the shapes leave open. Check with `tools/readpic.ps1 -Pic a.jpg,b.jpg -Words` on Windows. `auto_log.txt` has one `board` line per quarter, and `save/auto` keeps the newest 60 pictures, one of them of the pause menu at the horn.
- **Between pauses** `Read-ScoreStrip` reads the name strip NBA 2K23 shows after a basket ("K. THOMPSON 8 3/4").
- **`overlay.ps1`** is the window, `app/live-hud.ps1` what it says, `app/stage.ps1` the full-screen moments (objective done, next bucket wins, victory, defeat). The windows are kept out of screen captures (`SetWindowDisplayAffinity`), so the reader never reads them. Where that fails it steps aside and `Wait-Show` in the reader waits.
- **App frame**: `app/shell.js` and `app/shell.css` (loaded after the other styles). `#main` is what scrolls, not the window: use `Shell.y()` and `Shell.to()`. `#top` holds the section list, the bar and the wallet. `gamepad.js` needs `#top nav`.
- **Sudden death prize**: `SDWIN` in `modes.js`, paid in `finish()` with `x.sudden`.
- **Files over HTTP**: `Send-File` answers 304 while a file is unchanged.
- **Tests**: `tools/simclutch.ps1` (27 endings), `tools/simhud.ps1` (tracker sums), `tools/verify_overlay.ps1 -Out <folder> [-Live]` (Windows, draws every state), `node tools/verify_app.js` (the whole ending in the launcher).

## Added 18 December 2026, 23:30 (`app/rewards.js`, loaded last)
Finished and tested in a browser with a fake game. Not yet seen with the real game: the closing step after a real Triple Threat or Clutch Time game.
- **After a game (`ended`)**: `follow()` gets `final` from `auto.ps1`, stores the result in `S.pend.r` (a reload brings the page back) and opens a page with the score, the box score and "Close NBA 2K23 now?". Same page for five-on-five, Triple Threat and Clutch Time. Both buttons call `finish(..., { asked, closing })`. `S.exit`: `ask`, `close` (closes by itself), `stay`. Clutch Time keeps its four-pointer correction on that page.
- **Reward screen (`Rw.show`)**: `snap()` before, `gained(b)` after, one animated tile per thing added. Wrapped around `finish`, agendas, season levels, login, sets. `Rw.extra` takes extra tiles. New ways to pay need no extra work as long as they change `S` between the two calls.
- **Prizes that change** are all in `app/rotation.js` (`Rot`): ladder, Clutch Time, rings, Unlimited, Draft, boards, wheel, Weekend League, Flash. `TTL()`, `CTP()` and `LRING()` are functions. Prize kinds `pk` (a pack by id) and `spin` are paid in `payMore`.
- **Agendas of the week and of packs** are in `app/agendas.js` (`Drop`), saved in `S.drop[key]` with key `w<week>` or `p<pack id>@<end day>`. The goals use `Take.G`; `Take.finish` calls `Drop.played`. Ended ones are paid and removed by `Drop.tidy`.
- **Grading** is in `app/grade.js`: `S.grade[id]`, orders in `S.gradeq`. The bonus is added in `finish()`.
- `Show` ignores clicks whose button has left the page. Without that a click on Spin would also end the spin.
- **Triple Threat page (`V.tt`)**: `TTL()` = ladder by season wins (`since('s','tt')`, restarts monthly, paid flags `S.per.s.got['t'+n]`). `TTD` = six difficulty levels: wins needed, opponent overall against the trio, points added to every rating (`lifted`, at most 4), pay. The names are the game's own difficulty levels and are set in the game. `S.ttd` = a lower level chosen by hand.
- **Vault**: replaced in v1.10.0, see `app/vault.js` above.
- **Ascension** moved to `app/ascension.js` in v1.6.0, see above.
- The Clutch Time run prizes are in `Rot.ct()` (`rotation.js`), opponents get 2 rating points per 3 wins in the run.
- The game's own difficulty is set by `auto.ps1`, see the next section.
- Pictures `asc_*`, `vault`, `coins_*`, `prize`, `trophy`: `tools/art/fx2.py`, `fx3.py`. Previous version: `tools/old/before_ascension`, save copy `save/collection_before_ascension.json`.

## Difficulty, stars and performance (19 December 2026)
Seen in the real game on 19 December 2026 by hand: the menu path, the order of the levels, and that Blacktop uses the same setting. Not yet seen: `auto.ps1` doing it by itself on the owner's PC.
- **Menu**: main menu, Features (tag line "Customize your NBA 2K23 experience"), Settings is the preselected tile. Line 1 Game Difficulty (Rookie, Semi-Pro, Pro, All-Star, Superstar, Hall of Fame, wraps around), line 2 Quarter Length (minutes). Escape twice leads back, nothing asks to save. The settings count for Quick Play and Blacktop.
- **`auto.ps1`**: `Step-Settings` runs in front of `Open-Match` and `Open-Blacktop`, `Set-Values` reads and changes the two lines. Job fields: `diff` 0 to 5, `qlen` minutes, both optional. `save/game_settings.json` keeps the owner's own values (`od`, `oq`) and the last ones set (`ld`, `lq`). A job without `diff` puts the owner's own values back, and skips the page when nothing was changed. A failure never stops the game, it sets `warn` in the status, which the launcher shows. Owner's values on 19 December: All-Star, 4 minutes.
- **Which level**: `levelOf(m)` in `rewards.js`. Triple Threat by season wins, Clutch Time Pro plus one step per three wins in the run (always 5 minutes), Domination and Legends by stars. Events, Limited and Boss games have none.
- **Stars**: chosen before the game (`G.m.s`, default the next missing one). `DNEED` = win by 1, 6, 12. Levels Pro, All-Star, Superstar; Franchise Best and Legends one step higher. A smaller win gives the stars its margin reaches. Quarters of 5 minutes in NBA 2K23 and in games coached in the launcher.
- **Performance**: `perf()` gives points for points, rebounds, assists, steals, blocks, turnovers, field goal and three-point percentage, double-doubles, a 25-point scorer and the margin. Grades S, A, B, C, D. Paid as MT times the difficulty, half after a loss. Best score per opponent in `S.best`.
- `simEdge()` is the difficulty of games coached in the launcher. Test scripts `tools/simgame.ps1`, `tools/simbt.ps1` know the settings page (`-Diff`, `-Qmin`, `-CurD`, `-CurQ`, `-Mem`).
- Previous version: `tools/old/before_stars`, save copy `save/collection_before_stars.json`.

## Limited, Unlimited and the rules of every mode (`app/limited.js`, loaded last, 19 December 2026)
Researched before building. From NBA 2K23: one ring per weekend, a chance after every win, six weeks per season, four-minute quarters, ring prizes (15 tokens, promo pack, Diamond Prize Ball, 100 tokens, 25,000 MT, Takeover Option Pack), seven weekly rule sets, Unlimited Season Points for wins and losses (about 230 and 110 in close games), tiers Gold to Dark Matter at 6,000 points, prestige after that, the Vault after wins. My own choices: ring odds, tier steps below 6,000, tier prizes, prestige steps, the five rule sets without `from`, the End Game Pack on top of the sixth ring.
- **Every mode**: `QLEN` (minutes), `modeLv(m)` (difficulty), `ruleStrip(G)` (rules shown before a game). No mode is left on the owner's own settings, so `auto.ps1` visits the settings page every time.
- **Limited**: `S.lim` = this weekend (w, l, ring, m misses, doors waiting, box), `S.rings` = six-week season (`LS0` is week 1), lineup `S.ll`. Open Friday 17:00 to Sunday midnight (`limT`). `LRULE` holds the rules: `top`, `caps`, `need`, `all`, `same`, `exact`, `ovr`. `limCheck` lists each requirement, `limFits` filters the card picker, `limBuild` builds a legal lineup for the owner and for opponents. `Doors`: three doors, the ring is placed with 50, 65, 80, 100% (first to fourth win without it), certain on the eighth. `LRING` = prize per ring count.
- **Option Pack**: `S.opts`, waits until a card is chosen (`Opt`). Cards come from the real Takeover reward sets (`TAKE`), another set each season.
- **Unlimited**: `S.unl`, monthly. `UT` = tiers and prizes, `unlEnd` pays points.
- `S.held` may now also hold released packs by id ("Season 1 / Limitless"), read with `heldP`. `S.cups` = trophies on the Home page.
- Not built: Draft (NBA 2K23 had it), online play.
- Previous version: `tools/old/before_limited`, save copy `save/collection_before_limited.json`.

## Files
- `MyTEAM Revival.cmd`: starts `launcher.ps1` hidden.
- `launcher.ps1`: localhost web server on port 2323. Saves, starts the game, swaps the roster file, and installs or removes the extra faces. API calls need the header `X-MT: 1`.
- `app/app.js` interface and economy, `app/engine.js` game simulation, `app/patch.js` roster writer, `app/cards.js` card data, built by `tools/build_cards_js.py`.
- `auto.ps1`: opens the matchup in NBA 2K23 and reads the result (see Autoplay). `app/digits.txt`: digit shapes it reads numbers with.
- `app/live.js`: Domination tiers, events, agendas, season track, login streak, Boss games, upgrades, coaches, token market.
- `app/packs.js`: released packs, rotation, prices, sounds (`Snd`), opening and cutscenes (`Show`, `Fx`). `app/modes.js`: Home, Play, the Clutch Time run, card search (Ctrl+K).
- `app/look/fx` pictures and `app/look/snd` sounds, taken from the game's MyTEAM menu files by `tools/art/fxout.py` (needs `mt.py`). The game's `.mov` intro films use a codec browsers can't play.
- `app/ovr.js`: what ratings and badges add up to (made by `tools/ovr.js`).
- `app/look.js`: data of 676 jerseys, 111 courts, 51 balls, 207 logos and 103 coaches, made by `tools/mklook.py`. `app/look_ui.js`: their pages and what they do. `app/ball.js`: rebuilds a ball file at the size of the official ball's slot.
- `app/look/`: pictures made from the game's own files by `tools/art/`. `u` jerseys, `a` courts (by floor number), `b` balls, `l` logos.
- `app/club.js`, `app/club.css`: club profile, and the looks of account, sign-in and Auction House (pages in `app/cloud.js`).
- `web/`: the companion. Built from `app/` by `web/build_assets.py`, so change the app and build again. By hand: `web.js` (loaded first, sets `window.MTWeb`: no launcher, allowed pages and buttons, first pages, sign-in links), `web.css`, `sw.in.js`. It never uploads progress of its own, only the My Auctions list.
- `save/collection.json`: progress, plus one dated backup a day.
- `backup/roster_original.iff`: untouched roster from this install. `backup/saves/`: copy of the Steam saves made on 18 December 2026.
- `tools/`: Python scripts used to extract and decode the data. They need numpy and Pillow, and their paths need adjusting.

## Game file formats (worked out from this install)
**Archives** (`0A`, `0C`, `2S` ...): `0A` starts with a header. Archive count is a uint32 at 0x10. Entries start at 0x30, 0x30 bytes each: uint64 size, then the name at +16. All sizes and offsets are in units of 8 bytes. Odd-lettered files (`0B`, `0D`) are 1-unit padding and count too.

**`manifest`**: text, one line per file: archive, name, offset, size. The offset is global. Position in the archive = (offset - sum of the sizes of all earlier archives) * 8.

**`.iff`**: an ordinary zip. Textures are DDS and open in Pillow.

**`roster.RDAT`** (inside `roster.iff`, `myteam_roster.iff`, `sandbox_myteam_roster.iff`): 76 sections with checksums (see Crash notes). Each section ends with its own field list, and names are CRC-32 codes of plain words (`tools/field_names.txt`). `tools/roster_schema.py` prints every field of a section: 0 = all sections, 2 = players (986 fields), 9 = teams. Its positions count from the true start of a record, **8 more** than the table below. Player records are bit-packed, big-endian, **9,443 bits each**. Record 0's last name starts at byte 1869. Bit offsets from the start of a record:

| Field | Bit | Size |
|---|---|---|
| Last name, first name | 0, 320 | 20 characters each, UTF-16LE |
| Team | 752 | 8 (0-29 NBA in alphabetical order of nickname, 255 none) |
| Face ID (`png####.iff`) | 792 | 16 |
| Weight | 696 | 32-bit float, pounds |
| Head, appearance, unique ID, source ID, signature | true 928, 960, 1328, 5256, 672 | One per player, never duplicate |
| Voice name, portraits | true 1232; 1296 and 1312 | 32; 16 each |
| Jersey number | 836 | 8 |
| Position | 1360 | 3 (0 PG to 4 C) |
| Second position | 1363 | 3 (5 = none) |
| Durability | 8163 | 16 values of 8 |
| Passing Vision, Hands | 8299, 8315 | 8 each, stored like the attributes. `a[36]` and `a[35]` in `cards.js` |
| Tendencies | 8339 | 99 values of 8, 0 to 100. Names in `META.T` |
| Animations | `META.F` | 24 slots, each with its own bit and size. Triple Threat Style not found |
| Dunk packages | `META.DK` | 15 slots of 8, 0 = empty |
| Hot zones | `META.HZ` | 14 zones of 2 (0 cold, 1 neutral, 2 hot) |
| 64 badges | 9159 | 3 each (0 none, 1 bronze, 2 silver, 3 gold, 4 Hall of Fame). Order is `BADGES` in `cards.js` |
| 35 attributes | 7883 | 8 each, stored as (rating - 25) * 3 |

Card pictures: `chr_g<id>.iff` holds a head (256 px) and `chr_r<id>_a1.iff` a cut-out from a game (1024 px), both BC3, the id padded to four digits. The id is the roster's portrait number (bits 1296 and 1312), or the face number when both are 0. `app/game-art.js` draws them on cards through `GET /api/player-art`. `app/portraits.js` paints whole cards and the launcher writes them to `Mods` under the same two names, listed in `save/card_portraits.json`. Two editions of one player in a matchup, or a number another mod uses, get a number from 26000 up. Not confirmed on screen in the real game yet.

Attribute order is the `ATT` list in `app.js`. It was checked against 35 pasted rating sheets of exact cards; every label matches. `a[33]` is Intangibles, `a[34]` is unknown. Players: 4,274 in `roster.iff`, 2,958 in `myteam_roster.iff`, 3,034 in the sandbox version. Logo numbers do not match team numbers; the art here is already renamed by team.

`META` is at the top of `cards.js`. It was worked out by comparing 29 cards' 2KDB pages with their exact local records.

**Dynamic duos**: 122 pairs, 244 cards, each card in one duo (`DUOS` in `cards.js`, from `tools/duos.json`). The game downloaded its duo list from 2K's servers, so none of this is in the local files.
- Boosts were read from 24 cards' 2KDB pages (`BOOST`, from `tools/boosts.txt`). They follow no formula. The other 220 load when the owner copies a card page with its duo switch on and pastes it (`DB.st[id].d`). 2KDB does not display a Glove badge boost, so pasted boosts can miss that one badge.
- Boosts are amounts added to the card's own ratings (max 99) and badge levels (max 4). `boosted()` returns a changed copy; `c.a` and `c.b` always hold the base values.
- In launcher games a duo is boosted only while both are on the court. In NBA 2K23 the boost is written into the roster when both are in the 13 sent, so it lasts the whole game (Settings: Send duo boosts).

**Writing a lineup** (`patch.js`, `build`), for both teams:
0. Cards whose player is already on that NBA team keep their own record and only change seats (`home`). They are seated first. Every swap goes through `trade`, which tracks who lives where, so nobody is duplicated.
1. For each other card, find another record of the same player on a classic team or without a team. Best match: same face, portrait and voice present, closest ratings. NBA teams are never robbed.
2. Swap that whole record with the one in the roster spot (the team's active list: team table, bit 832, 13 entries of 32 bits). Team, record type, active flag, home team and contract stay with the spot (`SPOT`). Every ID still exists exactly once, so nothing the game looks up goes missing.
3. No free copy (37 cards, or the same player twice in one game): copy everything except the one-per-player entries. No record at all: see Missing players.
4. Write the card on top: name, face, number, positions, weight, badges, 35 attributes, Hands, Passing Vision, 99 tendencies, hot zones, animations, dunk packages.
5. Refresh checksums, pack to the exact size, read the result back. `Patch.build.log` says what happened to each card.

Every send starts from `backup/roster_original.iff`, so swaps never pile up.

## Team look
- **Jersey and court**: team table (type 0xe34fad55), bits 22224 + 32·i: 30 jersey slots, then two practice ones; bit 23248: arena. All are row numbers: jerseys are section 37 (1,126 rows of 2,652 bits, file name as bytes at bit 32), arenas section 7 (203 rows of 38,880 bits, name at 0, file name at 1552, 16-bit characters). `patch.js` `opt.look = {team, uni, arena}` writes them for the host team, all filled jersey slots at once.
- **Ball**: no field for it was found in the roster. `useBall()` puts the chosen `ball_gameplay_official_*.iff` into the slot of `ball_gameplay_official_nba_official.iff`, same size, original kept in `backup/ball`. Six balls are a little too big; `thin()` repeats some 4x4 blocks of the leather grain map for those. Blacktop uses the `nba_official` file (the ball there went invisible when it was replaced by a file with the wrong length).
- MyTEAM's own: jerseys `u252nba_*`, courts s708 to s711, balls `myteam_*` and `gemball_*`. Courts s708 to s711 were made for other modes and may not load in five-on-five.
- Some event jerseys (u922 to u928: Sour Patch Kids, TKO and others) have files but no row in the roster, so they can't be picked.
- **Pictures**: jersey pictures are in `frontend_uniforms/`, City ones come from `store/thumbnails/*_city_myplayer`. Courts are drawn from `f###.iff`: `floor.SCNE` is JSON without outer braces; a `.model` is one index block and one block per vertex stream, each starting with its size; textures are range-compressed (Min, Max, linear light); paint colours are constants in the `Simple` pixel shader. Textures of size 0 are in `shared/`, gzipped.

## File lengths in the archives
`0A` holds the index the game uses: after the archive table (0x30 + count * 0x30), 16 bytes per file, sorted by a 64-bit name hash, then `offset << 29 | length in bytes`. Offset is the same number as in `manifest`. The manifest's size is rounded up to 8 bytes, **the index has the real length**. A replaced file has to end (its zip end record) exactly at that real length, with the rest of the slot filled up. The first ball files ended up to 5 bytes too late, the game cut them off, and the ball was invisible (Triple Threat, 18 December 2026). `ball.js` `pack(entries, length, slot)` gets it right and is used for the balls and the ten files in `app/faces`; `tools/mkface.js` still writes the old layout, so run its result through `pack`. `roster.iff` was always right.

## Coaches
Bonus by gem: bronze to gold 1, emerald and sapphire 2, ruby 3, amethyst 4, diamond 5, pink diamond 6, galaxy opal 8. Each system lifts six ratings for guards, wings and centers (`CBON`, from nba2khq.com). Fourth value in `COACHES`: 0 card and system named by a source (fifth value says for which game year), 1 card named but system chosen here, 2 current NBA coach whose gem and system come from his system ratings in the roster (section 20, bits 1696 to 1759). In the real game a player's system fit decided how many of the six ratings he got; here everyone gets all six. The coach on the sideline is still the host team's. No coach card art is on disk; the owner pastes pictures (`DB.cimg`).

## Missing players
MyTEAM-only players are not in `roster.iff`, but 2K shipped their face scans. `tools/faces.py` holds the list, and it ends up in `cards.js`.
- `FACES`: 48 names with scan number (`png####.iff`, `face####.iff`), skin tone (from `appearance_info.RDAT` inside the png file) and surname sound (section 33). Numbers come from public cyberface ID lists and were checked to exist in this install.
- `DONOR`: complete record, head and appearance of 13 players who are only in `sandbox_myteam_roster.iff`.
- The writer swaps in an obscure spare player of the same size as a body, then sets face, voice, skin tone, height, wingspan and weight, and clears old portraits and career stats.
- Voice code = CRC-32 of the name in capitals, punctuation dropped, spaces as `_` (`VICTOR_WEMBANYAMA`). Height and wingspan: appearance table bits 0 and 15, 15 bits each, in tenths of a millimetre.
- No scan: Cincinnatus Powell, Darrick Martin, Deonte Burton, Chuck Cooper, Earl Lloyd, Nat Clifton. The owner's `E:\Missing\Deonte Burton\png19801.iff` is in a much older 2K format (header `94ef3bff`, not a zip) and has no texture file, so it can't be used.
- **Extra faces** (community scans from `E:\Missing`, `XFACES` in `cards.js`): Orlando Robinson in slot 7869, Keyonte George in slot 7520. No roster, coach, card or opponent uses those numbers. The ten files in `app/faces` were repacked by `tools/mkface.js` to the exact slot sizes: the largest textures were halved, `tangentspace` is "no" for Robinson, and George uses the BRAIDS configuration because his set has no headband or beard model.
- `launcher.ps1` (`Set-Faces`, API `faces` and `nofaces`) writes them into the archive the first time a sent lineup needs one. It saves each original to `backup/faces` first, refuses a size mismatch, a slot changed by something else, or a running game, and reads every file back. Settings > Extra faces removes them. Tested on a fake game: removal restores every byte. Not yet seen in the real game.
- To add another face: put a 2K23 scan (both `face#####.iff` and `png#####.iff`, plus hair files) into an unused slot with `mkface.js`, and add the name to `XS` in `faces.py`.
- Check by eye: Anthony Black (8085), because that number belonged to Kevin Pangos and no sign of a newer file was found.
- Saved rosters (`EBNH` header) are encrypted and are not read.

## Autoplay (`auto.ps1`)
Own hidden process, started by `POST /api/auto` with `{id, mode, left, right, me, opp}`; progress in `save/auto_status.json`, log in `save/auto_log.txt`, pictures of unknown screens in `save/auto/`. It takes pictures of the game's window, reads words with Windows' own text recognition, and presses keys only while the game is in front. It never touches the game's files, memory or code, and leaves agreements, purchases and Yes/No questions to the owner.
- Keys in the menus: arrows, Space = select (must be held about 0.2 s, quick taps are ignored), Esc = back, `[` `]` = previous or next team, `<` `>` = team category, left and right on the team screen = which side the player is on. `]` also switches teams in the box score.
- Path: main menu (Play Now is the fourth item, recognised by its description), Quick Play, team screen. Teams run alphabetically by nickname, the same order as `TEAMS`. The game remembers the last matchup. Left is away, right is home, and the owner's team is always on the right.
- Before starting, at least two of the five names on the right must match the lineup. Otherwise the game is using another roster.
- Keyboard and controller are the same player ("costasgr") in the game.
- Pause menu: score at the top left, then quarter and clock. Items vary, so it searches for BOX SCORE under the highlighted item.
- Box score: three full rows at a time, the list keeps its place when the team changes. Numbers are read with `app/digits.txt`, made from this game's font by `tools/mkdigits.ps1`. The team's points add up to the final score.
- After the buzzer: a FINAL board (bottom right, both scores side by side) after a few seconds, then the menu opens by itself with the clock at 0.0 and Box Score selected. SCORE SUMMARY is only there after a finished game. The final score is the one two sources agree on: board, menu header, box score totals. It is kept even if the game closes before the box score opens.
- `tools/simgame.ps1` runs the same steps against a simulated game (pwsh 7 works).
- The game reads the roster only when it starts, so a running game has to be closed first. The launcher asks, then closes it the normal way, never by force.

## Triple Threat and Clutch Time (`auto.ps1`, job `mode`)
**Triple Threat (`tt`)**: Play Now, Blacktop, Three vs Three. Both trios and seven low cards are written onto the 76ers, the first team of the Blacktop list, so all six are picked without changing team. Screens, as `Find-Blacktop` names them:
- `playnow`: four tiles, Blacktop is the fourth. `btmenu`: One to Five vs. The chosen tile has a light plate (`Get-Tile`).
- `btsides`: Ringers left, Ballerz right, PLAYER 1 starts in the middle. The owner takes the right side. Enter goes on.
- `btrules`: Court Size (half court is the default), Game Conditions = points to win (21 is the default and is set if it differs). 1v1 has only the second line.
- `btpick`: list on the left sorted by overall, picks alternate left and right (P1 opponent, P2 owner ...). The chosen row is white, picked rows turn grey. Keys are ignored for about two seconds after a pick.
- The game lists a few players surname first. `Get-Swap` tries every name both ways. If a name still isn't found, the one free row among the first six that fits nobody else is taken.
- If a menu step fails, `Wait-Owner` asks the owner to do it and then goes on watching, so the result is still read. The score form also has "Read it from NBA 2K23".
- `btstart`, then `btadv`: Enter twice. The game loads in 40 seconds.
- The board at the bottom right reads Ringers, shot clock, Ballerz (`Read-BtBug`). Baskets count one and two. The box score has the same layout as five-on-five.

**Clutch Time (`ct`)**: a Quick Play game on the Clutch Time arena, row 202 of the arena table (file s790, floor f790), written through `opt.look.arena`. `Step-Clutch` adds up the playing time from quarter and clock, whatever quarter length the owner uses. At five minutes a decided score ends it; a level score means sudden death and the next change of score ends it (see 22 December above). The game is paused for the check and the box score read. Afterwards the owner can add made four-pointers (`fours`), because it is unknown whether the game itself gives four on that court. The launcher's own simulation has four-point shots and sudden death built in.
Lineups: `S.line` five on five, `S.cl` Clutch Time (null = same as five on five), `S.tt` three ids.
Run rules (`clutch()` in `modes.js`): ten wins before three losses in a row, prizes at 2, 3, 5, 6, 8 and 10.

## Packs (`packs.js`)
- `realPacks()` turns the 2KDB sets of each season into packs, in release order (card IDs grow with the release date). Reward sets are left out, the sixteen playoff teams are one pack, End Game Kevin Durant is in Encore.
- `onSale()`: one promo a day, each stays three days; a season pack per week; a flash option pack every six hours; a season 7 or 8 pack on weekends. `CY0` is the day the cycle starts at season 1.
- Pack kinds are the game's (single, deluxe, option, box of 10, box of 20). The chance of a promo card, the prices in MT and the wraps are this launcher's. 2K's promo wraps were downloaded and are not on disk.
- Quick sell pays 20% of a card's price (`QS`), so packs can't be opened at a profit.
- Cutscenes run along the game's own reveal sounds: hit at 0 s, hints until 8.4 s, silence at 9.35 s, card at 9.95 s. `S.cut` full, short or off; `S.snd` volume.

## Economy (`live.js`)
- `S.n` holds lifetime counters. `S.per.d/w/s` hold their values at the start of the day, week and month, so progress = difference. Agendas and events are picked from the date, so they are the same after a restart.
- Events: Spotlight (a set's own squad, rotates every 3 days), Flash Challenge (lineup rule, every 6 hours), Weekend League (Friday 17:00 to Sunday midnight, 10 games), Prime Time (21:00 to 23:00, double pay). `scored()` runs once per finished game.
- Evolutions: `evoSteps`, `PEVO`, progress in `S.evo`. Opponents always use the base card (`asBase`).
- Head coach: `S.hc`. `upped()` = token upgrades only, `tuned()` = with training camp and head coach; `tuned()` goes into the game.
- Tokens: Boss games (`BOSS`), upgrades (`S.up`), training camps and boosters (`S.boost`), daily cards, player picks.
- `S.dom` keys: team, team + 100 for All-Time, team + 200 for Franchise Best.
- Agendas now include single-game 25-point and double-double challenges, plus daily/weekly rebound, assist and three-point goals and career stat milestones. Their rewards and generated tasks are Revival progression inspired by NBA 2K23's Agenda patterns, not a copied live 2K agenda schedule.
- `S.track` holds up to five pinned agenda/evolution targets, `S.pend.goals` (`liveGoals` in `app/shell.js`) every open one the running game can move. `overlay.ps1` reads both from `collection.json` and the live game from `auto_status.json`. `S.hud`: `key` = only with the shortcut. `S.stage`: `off` = no banners and no closing sequence. The sums are in `app/live-hud.ps1` (`Get-LiveObjectives`) and once more in `app/shell.js` (`liveObjectives`): change both.

## Crash notes
- Crash report: `%APPDATA%\2K Sports\NBA 2K23\CrashReport.txt` and `.dmp`. Access violation at NBA2K23.exe+0xBDDFEE, just before the main menu, on both tries (18 December 2026, 13:57 and 15:09).
- The code there looks up players by unique ID 2659 and 2660 (unedited players) and gets nothing back: the whole roster had been dropped.
- **Cause: stale checksum.** `roster.RDAT` is 76 sections, each starting with `BNDL`. From the section start: size at +4, type at +8, data length at +32, checksum at +36, data at +60. The next section is at +60+size. The checksum is the CRC-32 of the data followed by 22 fixed bytes (value for empty data: 0xB3005D98). The formula reproduces all 456 sections of the game's six roster files. The player section starts at byte 1808, its checksum is at 1844.
- **Fix:** `patch.js` recalculates the checksum of every edited section and reads the finished file back before it is sent. Confirmed: the game starts and plays.
- The first theory (the padding in the packed data) was wrong. That packing code is kept because it matches how the game's own files are packed.

- 18 December 2026, 18:06: the game closed on the after-game menu. The report shows exception 80000003 with `887a0005` (DXGI device removed), so the graphics driver lost the card. Not a roster error. Cause unknown, it happened while the screen was being switched by remote control.

## Card data
- All 3,284 cards in 214 sets. Name, overall, tier, set, positions, height, weight and badge counts come from the 2KDB player list, read on 18 December 2026.
- Card IDs are `K` + the 2KDB player ID. Pages: `/player/<id>` and `/collections/23/<group>/<set>`.
- 1,285 cards match a local record exactly (same player and same badge counts), so their attributes and badges are real. The rest have exact badge totals, but which badges, and the attributes, are estimates based on the same player. Tendencies, hot zones and animations (`SRC` in `cards.js`) are exact for those 1,285 cards, and come from the same player's closest version for the rest.
- The owner can paste a card's ratings, tendencies and animations tabs from 2KDB, each separately. Pasted data wins and is kept in `save/2kdb_cache.json`.
- Animation codes have names for about 84% of slots. Pasting the animations tab of an exact card teaches the launcher more names (`DB.an`). A pasted animation whose name has no known code is shown, but the game gets the player's closest version.
- 96 cards (81 players) have no local data, so they use position averages. Players without a record are built as described under Missing players.
- 2KDB pages contain 64-pixel thumbnails of other cards. The importer ignores pictures under 200 pixels and never replaces a sharper one.
- Rebuild with `tools/build_cards_js.py 2kdb_index.json players.json cards.js old/face_ids.txt`.
- Opponents (`OPP` in `cards.js`) are the local NBA and classic teams.

## Old collection
- `remote/MyTEAM` is encrypted (header `EBNH`, 8-byte blocks) and was rewritten when the game ran on 18 December 2026.
- The executable loads collections with server calls such as `CARD_GAME:GET_COLLECTION`, so the collection was held by 2K.
- `CDN.BIN`, `SYNC.BIN` and `TMP.BIN` are empty after the reinstall.
- Leads: a GDPR access request to 2K / Take-Two (the owner is in Greece), old screenshots or videos, a 2KDB account with saved lineups.

## Deliberate limits
- The executable is packed and protected. This project does not modify, unpack or bypass it, and it does not emulate 2K's servers.
- From 2KDB only the card list was read in bulk. Art is linked, not copied, and full stats are read per card. Automatic loading is off since 2KDB refused it.

## Next steps
1. See jersey, court and ball in the real game (none of the three has been seen there yet), first an NBA court, then the MyTEAM ones.
2. Check the exit prompt against the real game: launcher comes to the front, the game closes.
3. Most duo boosts still need a pasted 2KDB page.
4. Check in the real game: the Clutch Time horn, sudden death and closing sequence, Triple Threat from start to the closing step, the repaired dark matter ball.
5. Write opponents' classic teams and jerseys into the roster too.

## Native mode
Asked on 18 December 2026: tricking the game into entering its own MyTEAM menu. Not done. The mode fetches its collection, packs, lineups and matches from 2K as server replies (`CARD_GAME:...`), no recording of those replies is known, and the game code that checks the connection is packed and protected. This project does not bypass that protection.
