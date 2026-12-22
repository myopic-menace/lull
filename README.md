# Lull

Small games for a spare moment, and Solitaire. Android, offline, no ads, no permissions.

- **Five minutes:** a one-tap flyer with three worlds, and Rooftop Dash, a three-lane runner (fox or robot)
- **Sit down:** Solitaire with winnable deals, draw one or three, hints, undo and stats
- **Rules ready, screens to come:** 2048, Falling Blocks, Rat Slap, Nonogram, Sudoku, Minesweeper

## Code
- `src/` one Activity with a WebView. `assets/web/` is the whole app, plain JavaScript with no build step.
- `js/app.js` saving, screens, sheets. `js/rules/` the rules of each game, with no screen code.
- `js/solitaire.js`, `js/flyer.js`, `js/runner.js` the screens. A game is drawn 412 units wide and scaled to the phone.
- `js/deals.js` winnable deal numbers, made by `tools/make-deals.js`. Changing how `deal()` shuffles breaks them and saved games.
- `js/scenes.js` the night fair and the picture on each tile. `js/sound.js` makes every sound.

## Test and release
1. `node --test test/*.test.js` and `node test/ui.cjs` (plays the app in Chromium; needs Playwright).
2. Raise `versionCode` and `versionName` in `AndroidManifest.xml`, add `releases/notes-<version>.md`.
3. `tools/toolchain.sh` once, then `LULL_KEYS=<folder with lull.p12 and pass.txt> RELEASE=1 ./build.sh`.
4. Merge to main. `release.yml` checks the signer and publishes the APK.

Every release must be signed with the same key (`signing-cert.sha256`). Never make a new one.

Jost is under the SIL Open Font License (`assets/web/fonts/Jost-OFL.txt`). three.js r128 is under the MIT License, © 2010-2021 three.js authors.
