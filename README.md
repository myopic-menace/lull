# Lull

Small games for a spare moment, and Solitaire. Android, offline, no ads, no permissions.

- **Five minutes:** a one-tap flyer with three worlds that each play a little differently, goals, medals and bubbles; Rooftop Dash, a three-lane runner (fox or robot) with gaps, raised roofs, magnets, shields and goals; 2048 on three boards; Falling Blocks as classic, forty lines, two minutes, dig out or calm; Rat Slap against Bolt (who can learn your speed) or for two on one phone
- **Sit down:** Solitaire as Klondike, FreeCell, Spider, TriPeaks, Pyramid, Yukon or Golf, with hints that lead to a win; Nonogram with 183 pictures, eight murals in twelve pieces each, and endless patterns, unfinished pictures put aside until you come back; Sudoku in three kinds (classic, diagonal and sums) and four levels, and Minesweeper in five sizes without guessing. Hints say why, and wins without one are counted
- **Goals:** one after another in each five-minute game, and a **quick goal** a day in one of them, in Today’s puzzles
- **Today's puzzles:** one Solitaire, Nonogram, Sudoku and Minesweeper a day, picked by the date, with a calendar of the days before. **Your numbers** in Settings has every record.
- **Players** in Settings: up to six people on one phone, each with their own scores, saved games and settings. With one player nothing about it shows on the opening screen. With more, **Side by side** in Your numbers compares everyone's records.

## Code
- `src/` one Activity with a WebView. `assets/web/` is the whole app, plain JavaScript with no build step.
- `js/app.js` saving, screens, sheets. `js/rules/` the rules of each game, with no screen code.
- `js/solitaire.js` the card table; `js/solitaire-kinds.js` what is different in each kind (TriPeaks and Pyramid share `js/rules/peaks.js`). `js/daily.js` today's puzzles. A game asks `app.slot(...)` where it is kept, so a daily never touches your own game.
- `js/goals.js` the goals. A game calls `app.did(game, { kind: how many })` when something happens and shows what it gets back. The flyer and Rooftop Dash keep their own lists. Changing `QUICK` changes the goal of the day.
- `js/road.js` the long road: a hundred Solitaire deals, chosen by `tools/make-road.js`. Never change it, since people have stars there. `js/spider-lines.js` holds a win for each four-suit Spider deal, made by `tools/make-spider-lines.js`; other Spider hints search while you wait (`Spider.search`).
- The race of the day (bits.js, flyer.js, runner.js): the course comes from the date, in steps of 1/120 second so that it is the same on every phone. Anything that shapes the course must use `rand()`, never `Math.random()`. Your best try is saved as a path and drawn as a ghost.
- `js/drawing.js` draws a Nonogram for the other players (`Nonogram.unsure` and `mend` keep it solvable). `js/copy.js` puts every player's saves in one file and back; Android's part is `copyOut` and `copyIn` in MainActivity.
- Falling Blocks against Bolt: `versus`, `play` and `think` in rules/blocks.js. Bolt's board is a whole game of its own in `g.foe`.
- Falling Blocks keeps one unfinished game for each way to play (`blocks.kept`), Nonogram one unfinished pattern (`nono.kept.pattern`).
- `js/flyer.js`, `js/runner.js`, `js/twos.js`, `js/blocks.js`, `js/ratslap.js`, `js/nonogram.js`, `js/sudoku.js`, `js/mines.js` the screens. A game is drawn 412 units wide and scaled to the phone.
- A sheet that opens from another one gives `sheet(...)` an `up`, so back returns to it. In the flyer and the runner the arrow and Android back both pause first, then leave.
- A new screen must be leavable: `test/ui.cjs` taps the back button and uses Android back in every game.
- Shortcuts on the app icon are in `res/xml/shortcuts.xml`; each sends `lull:<game>` to `Lull.start`.
- `js/bits.js` what the board games share: top bar, bottom bar, clock, end box, new game sheet.
- `js/pictures.js` the nonogram pictures. Solved ones are saved by name, so don't rename them. A capital letter is a gap in the puzzle that only gets its colour at the end.
- `js/murals.js` the nonogram murals, painted and cut up by `tools/make-murals.js`. Once released, a mural must not change: `test/pictures.test.js` pins them.
- `js/deals.js` winnable deal numbers, made by `tools/make-deals.js`, and how hard each is in `js/deal-levels.js`, made by `tools/rate-deals.js`. Changing how `deal()` shuffles breaks them and saved games. `js/spider-deals.js` is the same for Spider, made by `tools/make-spider.js`, and `js/peaks-deals.js` for TriPeaks and Pyramid, made by `tools/make-peaks.js`, and `js/more-deals.js` for Golf and Yukon, made by `tools/make-more.js`.
- `js/rules/sudoku.js` holds one set of rules for each kind; `Sudoku.of(game)` gives the right one. Today's puzzles come from the makers, so `test/more.test.js` checks that old days stay as they were.
- `js/players.js` who plays on this phone. The first player's saves stay in `lull`, where they always were; the others have `lull-2` and on. `app.data` is always the one who is playing, so a game never has to know.
- Saved data only ever gains parts. `test/ui.cjs` opens a 0.2.1 save (job `old`) and several broken ones.
- `js/scenes.js` the night fair and the picture on each tile. `js/sound.js` makes every sound.

## Test and release
1. `node --test test/*.test.js` and `node test/ui.cjs [folder] [jobs]` (plays the app in Chromium; needs Playwright).
   Also `node test/looks.cjs [folder] [sizes]` (every screen at eight sizes, with larger text and a well used save) and `node test/checks.cjs [numbers] [away] [stuck]`. All run on every pull request, and must find nothing before a release. `test/saves` holds a played save of every version: add one for each release.
   `node tools/monkey.cjs [seconds]` plays every game at random, looking for errors.
   `node tools/reopen.cjs [seconds]` closes and reopens every sit-down game in the middle, and checks that nothing is lost.
2. Raise `versionCode` and `versionName` in `AndroidManifest.xml`, add `releases/notes-<version>.md`.
3. `tools/toolchain.sh` once, then `LULL_KEYS=<folder with lull.p12 and pass.txt> RELEASE=1 ./build.sh`.
4. Merge to main. `release.yml` checks the signer and publishes the APK.

Every release must be signed with the same key (`signing-cert.sha256`). Never make a new one.

Jost is under the SIL Open Font License (`assets/web/fonts/Jost-OFL.txt`). three.js r128 is under the MIT License, © 2010-2021 three.js authors.
