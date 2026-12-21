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

Open the [MyTEAM Revival web companion](https://myteam-nba-2k23-revival.vercel.app/) in a browser on Android, Windows, macOS, or another device. Create a profile and choose a starter collection to try the online market. On Android Chrome, use **Add to Home screen** to install it like an app.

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

## Agendas and in-game tracker

The Agendas page now has daily, weekly, and career objectives with stat challenges for points, rebounds, assists, made threes, 25-point games, and double-doubles, alongside game-mode and collection goals. These use the same broad challenge patterns as NBA 2K23 MyTEAM Agendas; the Revival objectives and rewards are its own offline progression.

Choose **Track in game** on up to five daily or weekly objectives, or pin an owned card's evolution goal from its card details or Evolutions page. Choose **Open game tracker** before starting NBA 2K23. The small always-on-top panel shows the live game score and clock, keeps the selected targets visible, and plays a completion alert when tracked progress reaches a target. Press **Ctrl + Shift + O** on the keyboard or hold **L3 + R3** on a connected controller for a moment to hide or show it.

The launcher reads the live scoreboard and clock during play. It reads player-by-player box-score stats after the game, so stat agendas and evolutions update when that box score is processed; the overlay does not claim individual stats before then. Use NBA 2K23's borderless or windowed mode for the panel to stay visible over the game.

The online auction house and profiles are community services. They do not connect to NBA 2K's online servers, and the project does not provide live online matches. No real-money sales are supported.

## Updating

Check [GitHub Releases](https://github.com/costaskk/MyTeam-NBA-2K23-Revival/releases) for new versions. Download and extract the latest setup ZIP, then run its installer and choose the existing install location. Your save and backup folders stay in place.

## Development

- Desktop application: `app/`
- Windows installer and package builder: `packaging/`
- Web companion: `web/`
- Supabase schema and auction logic: `supabase/migrations/`

Create a version tag such as `v1.0.1` and push it to publish a GitHub Release. The release workflow builds the Windows setup ZIP and attaches it automatically.

Found a problem or have an idea? [Open an issue](https://github.com/costaskk/MyTeam-NBA-2K23-Revival/issues).
