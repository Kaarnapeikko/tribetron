# Manual smoke checklist (Svelte build)

Written for the Svelte build in phase 6. Routes come from `src/lib/router.svelte.ts` and `src/App.svelte`, screens from `src/screens/`. The old gulp, karma and AngularJS notes were removed. The Phase 0 list this replaces is in git history.

## What was run, and what was not

Run against commit `phase6-cleanup-release` (FEAT-003), Node 22, no browser available:

- `npm run typecheck`: 0 errors, 0 warnings (includes Svelte a11y checks).
- `npm run lint`: clean.
- `npm test`: 398 Vitest tests passed. They render the screens in jsdom with Testing Library (menu, shop, battle flow, minigames, victory, save and load with `src/lib/fixtures/save-v1.json`, `ModalFrame` dialog behaviour and Escape).
- `npm run build` then `npm run preview`, and `curl` against `http://localhost:4173/`: the index, the built JS and CSS, `img/title.png`, `res/level0.json`, `Tribetron.mp3` and `tribetron.ico` all answered 200. The built CSS refers to images as `../img/...`, and `index.html` uses `./assets/...`, so the build is usable from a subpath.

**Not run:** any pass in a real browser. A headless Chromium could not be installed here (`npx playwright install chromium` failed to download), so nothing below was clicked through, and no layout was looked at at 360 px width or on a touch device. Every box below is left unchecked on purpose. A human has to run them.

General rule for each item: no errors in the browser console, no blank screens, no stuck loading state.

Setup: `npm ci && npm run build && npm run preview`, open the printed URL in a fresh profile with the console open, clear `localStorage` for the origin first. Also repeat sections 1 to 3 once in a 360 px wide viewport (browser device mode) and once with a touch device.

Tester: ________  Date: ________  Commit: ________  Browser: ________

## 1. Main menu (`/`)

1. Load the app root. Five buttons show: New Campaign, New Rumble, Load Game, Jump to scenario, Help. Jump to scenario is a testing cheat: it lists the campaign scenarios and starts a campaign at the chosen one with 5000 trib and the matching level.
2. Load Game is disabled when `localStorage` has no `tribetronSave.player`.
3. Click Help, read it, close it with Ok. Open it again and close it with Escape. Focus returns to the button that opened it.
4. Click the battle image (tutorial video, needs internet).
5. Open `#/nonsense`. It redirects to `/`.

- [ ] Pass  - [ ] Fail  Notes:

## 2. Campaign battle (`/game`, `/shop`, `/battle`, `/custombattle`)

1. New Campaign. Dialog defaults to `Thunder` and `Superions`. Escape cancels it. Continue goes to `/game`.
2. The first scenario is a venture (section 6). Finish it, then continue. The next scenario is a plain battle.
3. `/game` shows the player panel and the next battle panel with the Shop button.
4. Buy bots in the shop until the roster is full, then To Battle.
5. On `/battle` place bots, Play, watch to the end, use the speed buttons.
6. Win: Continue Campaign. Lose: back to the main menu.
7. Reach a `battle` scenario (`Watchout`, `BehindWall`, `Bombs`, `Combs`, `Hackers`, `Final`). It must open `/custombattle`. Use an ability.
8. Battle feedback: damage shows a red `-N` floating up and the health bar drops with an orange trail catching up. Healing shows a green `+N`. The bot whose turn it is has a yellow ring. With reduced motion on, numbers do not move and the bar does not ease.
9. Opening `/battle` or `/game` with no player redirects to `/`.
10. Bot info: right click (mouse) or long press (touch, 500 ms) a roster bot on `/game`. The info dialog opens, Escape closes it.

- [ ] Pass  - [ ] Fail  Notes:

## 3. Rumble (`/rumble`)

1. New Rumble, Show Map Options, change width (5 to 15), height, bots per team (1 to 20), traps, random walls. Try values outside the limits.
2. New Game, Play, pause, next turn, full turn, speed.
3. Let it finish. New Game starts a fresh one.

Expected: invalid settings show a red message and do not start. The game ends with a winner or tie message.

- [ ] Pass  - [ ] Fail  Notes:

## 4. Custom battle (`/custombattle`)

1. Reach a `battle` scenario, fill the roster, To Battle.
2. Walls and preplaced objects match the scenario file in `public/res/`.
3. Play to the end, Continue Campaign.

- [ ] Pass  - [ ] Fail  Notes:

## 5. Pairs (`/pairs`)

1. Reach the `pairs` scenario (third in the campaign), click Memory Challenge.
2. Flip cards. Matches stay up, mismatches flip back.
3. Win once (reward added) and Skip once (no reward).

- [ ] Pass  - [ ] Fail  Notes:

## 6. Venture (`/venture`)

1. First scenario `HereItBegins`, click Travel.
2. Move with arrow keys and with clicks on adjacent areas. Try a mine, an enemy, a wall, money.
3. Reach the exit and continue. In another run, die and return to the main menu.

- [ ] Pass  - [ ] Fail  Notes:

## 7. Conquest (`/conquest`)

1. Reach `conquest0`, click Conquest.
2. Select and move pieces, wait for the computer reply.
3. Win (reward) and Skip (no reward).

- [ ] Pass  - [ ] Fail  Notes:

## 8. Chess (`/chess`)

1. Reach `chess0`, click Chess.
2. Legal moves are highlighted, only legal moves can be made, the computer replies (depth 3, expect a short pause).
3. Play to a game over message or use Skip.

- [ ] Pass  - [ ] Fail  Notes:

## 9. Shop (`/shop`) and sell or repair

1. Tick Show unavailable. Bots above the player level are listed but not buyable.
2. Buy an affordable bot. Money and roster update.
3. Try an unaffordable bot and a purchase past the roster limit.
4. Click a roster bot to open Sell or Repair. Sell one, repair a damaged one. Escape cancels back to the shop.
5. To Battle stays disabled until the roster is full.

- [ ] Pass  - [ ] Fail  Notes:

## 10. Save and load

1. In a campaign with spent money, two bots, a damaged bot and level above 1, click Save Game on `/game`.
2. In dev tools check `localStorage` has `tribetronSave.player` and `tribetronSave.campaign`.
3. Reload. Load Game is enabled. Click it. Name, team, money, level, roster health and scenario match.
4. The level-up dialog does not reappear for the loaded scenario.
5. Install `src/lib/fixtures/save-v1.json` into `localStorage` (see `docs/save-fixture.md`) and load it.

- [ ] Pass  - [ ] Fail  Notes:

## 11. Accessibility and mobile (new in phase 6)

1. Tab through the main menu and a modal. Focus stays inside an open modal and is visible.
2. Screen reader (or the browser accessibility tree): modals are announced as dialogs with a name, images have alt text or are decorative.
3. At 360 px width: no page-level horizontal scroll, columns stack, buttons are easy to tap, boards scroll sideways inside their own area, the sound toggle does not cover content.
4. On a touch device: long press on a bot shows its info.

- [ ] Pass  - [ ] Fail  Notes:

## 12. Deployed build

After the first deploy to GitHub Pages, open the Pages URL. The title image, bot sprites, level JSON (start a campaign) and music (sound toggle) all load from the subpath.

- [ ] Pass  - [ ] Fail  Notes:

## Final result

- [ ] All sections pass. Console free of unexpected errors.
- Failures and notes:
