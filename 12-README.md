# Night Shift at the Star Depot

A packing puzzle in twelve nights, playable in the browser.

You run the night shift at the Star Depot: loose stars arrive in the crate,
and the sky wants them back in constellation shapes before dawn. Fit every
piece of the night's order onto the sky. Overlap is the only sin.

- 12 nights: anchors, nebulas, six-star arcs, denser skies.
- Every night is guaranteed solvable (generated with a backtracking solver).
- Original generative music and SFX (WebAudio, no assets).
- English. A Mafalda game (mafiConstruct).

## Controls
- Mouse: click a crate piece, move, click the sky to dock. Click a docked piece to lift it.
- R rotate, F flip, Z undo, H hint, M mute.
- Keyboard-only: Tab picks the next crate piece, arrows move the ghost, Enter docks.

## Tech
Phaser 4 + Vite, static build in `dist/`.
Levels: `src/levels.js` (fixed seeds, verified solvable by `test/` harness).
Diagnostic bot (`test/bot-run.mjs`) plays all 12 nights through real keyboard input;
it proves completability, not fun.

## Dev
```
npm install
npx vite build      # static bundle in dist/
npx vite            # dev server
node test/solver-test.mjs && node test/model-test.mjs
```
