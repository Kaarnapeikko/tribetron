# Spec port audit (Phase 5, issue #11)

Every legacy Jasmine spec has a Vitest counterpart. The legacy specs (`spec/`) were removed in Phase 6; the table is kept as a historical record.

| Legacy spec | Vitest counterpart | Notes |
| --- | --- | --- |
| `spec/abilitiesspec.js` | `src/lib/abilities.test.ts` | |
| `spec/aispec.js` | `src/lib/ai.test.ts` | |
| `spec/areaspec.js` | `src/lib/area.test.ts` | |
| `spec/botspec.js` | `src/lib/robots/robot.test.ts`, `src/lib/robots/robotnumbers.test.ts` | |
| `spec/campaignspec.js` | `src/lib/campaign.test.ts` | |
| `spec/chessaispec.js` | `src/lib/chess/ai.test.ts` | |
| `spec/gamehandlerspec.js` | `src/lib/game.test.ts` | |
| `spec/lootspec.js` | `src/lib/loot.test.ts` | The "service should be defined" case was an AngularJS DI check and has no meaning without DI. |
| `spec/playerspec.js` | `src/lib/player.test.ts` | |
| `spec/saveloadspec.js` | `src/lib/saveload.test.ts` | |
| `spec/savefixturespec.js` | `src/lib/saveload.test.ts` ("save captured from the old build (v1)") | Still reads `spec/fixtures/save-v1.json`. The "navigates to /game" case is covered by `src/screens/screens.test.ts` (load game). |
| `spec/trapspec.js` | `src/lib/trap.test.ts` | |

## AngularJS test dependencies

`angular`, `angular-mocks` and `angular-route` do not appear in `package.json`, `package-lock.json` or any import under `src/`. The only mentions of "Angular" in `src/` are comments and the `purity.test.ts` check that logic modules do not use it.

## Component tests for the battle flow

- `src/screens/battle.test.ts`: rendering, auto-play, speed, round limit, win reward, custom battle, tactics, rumble, board.
- `src/screens/battleflow.test.ts`: ability selection and targeting, repair and attack through board clicks, input lock during the enemy turn, level-gated Stun with cooldown, defeat without reward, and the campaign flow from the hub through the shop into `/battle`.

## Playwright smoke test

Skipped. `@playwright/test` installs from npm, but `npx playwright install chromium` fails in the sandbox (browser download blocked), so a smoke test could not be run or verified. The package was not added to `package.json`.
