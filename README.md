<p align="center"><img src="src/logo.svg" width="96" alt="Neon Bookshelf logo"></p>
<h1 align="center">Neon Bookshelf</h1>
<p align="center">A personal library you can walk through: every book in 3D, on neon shelves.</p>

![Books orbit the logo while loading, fly to their shelves, and one opens to show its details](docs/demo.webp)

## What it does

- **Browse** with the mouse wheel, zoom with Ctrl + wheel, drag to move, and turn any book in your hands.
- **Find** a title, author or topic while typing, even with a typo or a missing accent.
- **Group** by shelf, category, author, reading status or rating, as spines or as front covers.
- **Rearrange** by dragging a book to another place, pile or shelf. Books hidden behind others get their own back row. Moves stay in the app until you say you made them at home, and you can switch between your real bookcase and your changes.
- **Organize** starting from your bookcase as it is now. Every other order (author, category, period, color) is a simulation you can walk through up close and compare with your real bookcase, and adopting one asks you twice. By color comes in six arrangements, such as rainbow or columns, plus one where you choose the sequence.
- **Set aside** books that are for sale, in rotation, lent out or to give away.
- **Choose a bookcase** in Settings: neon, or white with glass doors.
- **Choose a look** in Settings: the classic satin blue, or a modern one.
- **Right-click** a book to open it, edit it, rate it or move it to another shelf. Right-click elsewhere to search, change the view or jump to a section.
- **Use the keyboard** for almost everything. Press `?` to see every shortcut.
- **Keep books you are lending, selling or giving away in a trunk** at the foot of the bookcase. Open it to see them full screen.
- **Read** when each book was written, what the author was doing then, and who they were.
- **Track** stars, likes, notes, purchase dates and prices, with spending by month and category.
- **Add books by** title, author, ISBN or barcode (camera, photo or USB scanner). Details come from Open Library, with a publisher filter, and you can correct everything. Paste, drag or photograph the cover and straighten it.
- **Discover** what to read next. The app works out your themes and suggests books on your own computer, with no AI and no account, whether you own three books or a thousand.
- **Meet authors** offline: more than 200 profiles with portraits, main works, a life timeline, studies, awards, influences, anniversaries and what was happening in the world. Your own books come first. Profiles are in Spanish for now.
- **Leave it on** in Ambient mode: clock, weather, 21 radio stations from Chile plus a search for others, your current page and a calm background. The radio keeps playing across the app, with its controls always in view and support for media keys.
- **Follow** book news from 28 publishers, magazines and blogs in Latin America and Spain, and check the weather.
- **Play**, with rules, hints and restart, Minesweeper, chess, checkers, blackjack, and two games made from your own books.
- **Run it on older computers**: it measures the hardware and picks a graphics level.
- **Use it in** Spanish or English. No account, no server: the inventory is a file on your computer. News, weather, radio and book search go online only when you use them.

## Install

Download the installer from [Releases](../../releases/latest): `.exe` for Windows, `arm64.dmg` for Apple silicon Macs, `x64.dmg` for Intel Macs.

The installers are not signed with a paid certificate. On Windows choose **More info → Run anyway**. On a Mac, try to open the app once, then go to **System Settings → Privacy & Security → Open Anyway**.

## Your data

Your shelves start empty. Add a book with just its title; everything else is optional. Your inventory stays in `Documents/Neon Bookshelf`. To keep several computers in sync, choose the same OneDrive, iCloud or Dropbox folder in **Settings** on each one.

## Development

```sh
npm install
npm start      # build and open the app
npm test
npm run dist   # create the installer
```

Built with Electron, three.js and Vite. Pushing a `v*` tag builds and publishes the installers.

## Feedback and license

Issues and comments are welcome; pull requests are not accepted. All rights reserved: copying, modifying or redistributing this project requires permission. See [LICENSE](LICENSE). Author portraits keep their own licenses: see [LICENSES/portraits.txt](LICENSES/portraits.txt). Facts about authors include data from Wikidata (CC0).
