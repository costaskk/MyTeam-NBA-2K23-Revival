# MyTEAM Revival 2K23: handoff

Last updated 18 December 2026. Everything needed to continue this project with another AI or by hand.

## Goal
NBA 2K23's servers closed on 31 December 2024, which removed MyTEAM. The owner (PC, Steam, Windows 11) wants it back offline: their collection, sets, pack opening, playable modes, real cards playable in the game, and an earnable currency to buy packs. No real money anywhere.

## Status
| Part | State |
|---|---|
| Launcher, collection, sets, packs, market, agendas, MT and tokens | Working, tested in Chrome |
| Modes: Domination, Legends Domination, Triple Threat, Clutch Time, Limited | Working as a live simulation |
| Sending a lineup into NBA 2K23 | Archive write and restore tested on a copy with the same layout. **Not yet tested inside the running game** |
| Importing from 2KDB by copy and paste | Tested with sample HTML built from the real page text, not with a real browser paste |
| Old collection | Not recoverable from disk (see below). Rebuilt by hand on the Rebuild page |
| Windows | Starts and saves on the owner's PC (a save file was written on 18 December 2026) |
| Batch add | Rebuild page: filter, then "Add all matching cards". Tested |

## Files
- `MyTEAM Revival.cmd`: starts `launcher.ps1` hidden.
- `launcher.ps1`: localhost web server on port 2323. Saves, starts the game, and swaps the roster file. API calls need the header `X-MT: 1`.
- `app/app.js` interface and economy, `app/engine.js` game simulation, `app/patch.js` roster writer, `app/cards.js` card data, `app/sets.js` index of 2KDB sets.
- `save/collection.json`: progress, plus one dated backup a day.
- `backup/roster_original.iff`: untouched roster from this install. `backup/saves/`: copy of the Steam saves made on 18 December 2026.
- `tools/`: Python scripts used to extract and decode the data. They need numpy and Pillow, and their paths need adjusting.

## Game file formats (worked out from this install)
**Archives** (`0A`, `0C`, `2S` ...): `0A` starts with a header. Archive count is a uint32 at 0x10. Entries start at 0x30, 0x30 bytes each: uint64 size, then the name at +16. All sizes and offsets are in units of 8 bytes. Odd-lettered files (`0B`, `0D`) are 1-unit padding and count too.

**`manifest`**: text, one line per file: archive, name, offset, size. The offset is global. Position in the archive = (offset - sum of the sizes of all earlier archives) * 8.

**`.iff`**: an ordinary zip. Textures are DDS and open in Pillow.

**`roster.RDAT`** (inside `roster.iff`, `myteam_roster.iff`, `sandbox_myteam_roster.iff`): no checksum found. Player records are bit-packed, big-endian, **9,443 bits each**. Record 0's last name starts at byte 1869. Bit offsets from the start of a record:

| Field | Bit | Size |
|---|---|---|
| Last name, first name | 0, 320 | 20 characters each, UTF-16LE |
| Team | 752 | 8 (0-29 NBA in alphabetical order of nickname, 255 none) |
| Face ID (`png####.iff`) | 792 | 16 |
| Jersey number | 836 | 8 |
| Position | 1355 | 8 (0 PG to 4 C) |
| 35 attributes | 7883 | 8 each, stored as (rating - 25) * 3 |

Attribute order is the `ATT` list in `app.js`. It was inferred from known players; index 20 (Pass Perception) is the least certain. Players: 4,202 in `roster.iff`, 2,958 in `myteam_roster.iff`, 3,034 in the sandbox version. Logo numbers do not match team numbers; the art here is already renamed by team.

**Writing a lineup**: `patch.js` changes name, face, number, position and the 35 attributes of one team's first 13 players, recompresses at level 9, and pads with empty deflate blocks so the file keeps its exact size. Height, body, badges, animations and tendencies still belong to the replaced player, because those fields are not decoded.

## Card data
- 2,040 player versions come from the local MyTEAM rosters. Attributes are real. **Overalls are estimated** by a fit to about 80 known launch ratings (average error about 1.5), and gem tiers follow from them.
- 88 cards (End Game, Invincible, Splash Zone) use names and overalls from 2kdb.net. LeBron's End Game card is all 99s there and the rest of that set is assumed to match. Invincible and Splash Zone attributes are approximations.
- Real card photos, set names and later cards were streamed by 2K and are not on disk. The launcher shows 2KDB art only for cards the user imports, by linking to it.

## Old collection
- `remote/MyTEAM` is encrypted (header `EBNH`, 8-byte blocks) and was rewritten when the game ran on 18 December 2026.
- The executable loads collections with server calls such as `CARD_GAME:GET_COLLECTION`, so the collection was held by 2K.
- `CDN.BIN`, `SYNC.BIN` and `TMP.BIN` are empty after the reinstall.
- Leads: a GDPR access request to 2K / Take-Two (the owner is in Greece), old screenshots or videos, a 2KDB account with saved lineups.

## Deliberate limits
- The executable is packed and protected. This project does not modify, unpack or bypass it, and it does not emulate 2K's servers.
- 2KDB has not been bulk-copied. Keep imports user-driven.

## Next steps
1. Test a lineup in the running game: Play Now with the default roster. If the game misbehaves, use Settings > Restore original roster, or Steam's "Verify integrity of game files".
2. Decode height, weight, badges and tendencies. Compare two records of the same player, or a player edited in-game.
3. Replace estimated overalls with real ones as sets are imported.
4. Write opponents' classic teams and jerseys into the roster too.
