# Lull

Small games for a spare moment, and Solitaire. Android, offline, no ads, no permissions.

- **Five minutes:** a one-tap flyer with three worlds, and Rooftop Dash, a three-lane runner (fox or robot), 2048, Falling Blocks, and Rat Slap against Bolt or for two on one phone
- **Sit down:** Solitaire with winnable deals, draw one or three, hints, undo and stats; Nonogram with 41 pictures and endless patterns; Sudoku in four levels; Minesweeper that never needs a guess

## Code
- `src/` one Activity with a WebView. `assets/web/` is the whole app, plain JavaScript with no build step.
- `js/app.js` saving, screens, sheets. `js/rules/` the rules of each game, with no screen code.
- `js/solitaire.js`, `js/flyer.js`, `js/runner.js`, `js/twos.js`, `js/blocks.js`, `js/ratslap.js`, `js/nonogram.js`, `js/sudoku.js`, `js/mines.js` the screens. A game is drawn 412 units wide and scaled to the phone.
- A new screen must be leavable: `test/ui.cjs` taps the back button and uses Android back in every game.
- `js/bits.js` what the board games share: top bar, bottom bar, clock, end box, new game sheet.
- `js/pictures.js` the nonogram pictures. Solved ones are saved by name, so don't rename them.
- `js/deals.js` winnable deal numbers, made by `tools/make-deals.js`. Changing how `deal()` shuffles breaks them and saved games.
- `js/scenes.js` the night fair and the picture on each tile. `js/sound.js` makes every sound.

## Test and release
1. `node --test test/*.test.js` and `node test/ui.cjs` (plays the app in Chromium; needs Playwright).
2. Raise `versionCode` and `versionName` in `AndroidManifest.xml`, add `releases/notes-<version>.md`.
3. `tools/toolchain.sh` once, then `LULL_KEYS=<folder with lull.p12 and pass.txt> RELEASE=1 ./build.sh`.
4. Merge to main. `release.yml` checks the signer and publishes the APK.

Every release must be signed with the same key (`signing-cert.sha256`). Never make a new one.

Jost is under the SIL Open Font License (`assets/web/fonts/Jost-OFL.txt`). three.js r128 is under the MIT License, © 2010-2021 three.js authors.
