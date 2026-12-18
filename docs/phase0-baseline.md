# Phase 0 baseline status

## Result

The existing Jasmine specs were **not executed** in the environment where this phase was prepared.

- `npm install` failed with `403 Forbidden - GET https://registry.npmjs.org/angular` (the sandbox has no access to the npm registry).
- No `node_modules/` directory and no offline npm cache with the required packages exist, so `gulp bundle` and `karma` cannot run.
- The eight spec files that existed before this phase (`spec/abilitiesspec.js`, `aispec.js`, `areaspec.js`, `botspec.js`, `gamehandlerspec.js`, `lootspec.js`, `playerspec.js`, `trapspec.js`) are therefore **unverified**. They have no recorded pass or fail result. The number of tests inside them was not measured.
- Specs added in this phase (see below) were checked only with `node --check` and by reading them against the source. They have never run either.

Static checks are not a substitute for a test run. Treat this baseline as "not established" until the steps below have been done once on a machine with network access.

## Commands to establish the baseline

Run these on a machine with npm registry access, Firefox installed, and a Node version that gulp 3 supports (Node 10 or older is the safe choice):

```
npm install
npx gulp bundle     # builds dist/bundle.js, which karma.conf.js loads
npm test            # gulp test -> karma, Firefox, html reporter
```

Record the result (number of specs, failures) in this file. If the old toolchain does not build, the issue says to port the specs first and treat the ported run as the baseline.

## Specs added in Phase 0 (all unexecuted)

| File | Covers |
| --- | --- |
| `spec/gamehandlerspec.js` (extended) | `GameHandler` turn queue, `isOver`, `getWinner` |
| `spec/campaignspec.js` | `Campaign` service |
| `spec/saveloadspec.js` | `SaveGame` and `LoadGame` round trip |
| `spec/chessaispec.js` | `ChessAI` |
| `spec/savefixturespec.js` | `LoadGame` against a synthesized save fixture |

Other Phase 0 documents: `docs/smoke-checklist.md`, `docs/save-fixture.md`.

Note: `spec/saveloadspec.js` and `spec/savefixturespec.js` write to and clear the browser's `localStorage`. They back up and restore the existing values, but run them in a fresh Karma browser profile anyway.
