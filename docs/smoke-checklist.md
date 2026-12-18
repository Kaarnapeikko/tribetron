# Manual smoke checklist (AngularJS build)

**Status: not executed.** This checklist was written from the routes in `app/js/tribetron.js`, the partials in `app/partials/` and the controllers in `app/js/controllers/`. No browser build of the app could be run where it was written (no npm registry access, no `node_modules`). Every box below is unchecked. Run it once against the current AngularJS build to establish the baseline, then again after each migration phase.

## Setup

1. `npm install`, then `npx gulp serve` (or `npx gulp bundle` and serve `app/`).
2. Open the app in a fresh browser profile, with the developer console open.
3. Clear `localStorage` for the origin before starting.

General rule for every item: **no errors in the browser console, no blank partials, and no stuck loading state.** Record the browser and build (git commit) used.

Tester: ________  Date: ________  Commit: ________  Browser: ________

## 1. Main menu (`/`, `MainController`)

Steps:
1. Load the app root.
2. Check the four buttons: New Campaign, New Rumble, Load Game, Help.
3. Click Help, read the dialog, close it.
4. Click the battle image once (tutorial video).

Expected:
- All four buttons show. Load Game is disabled when `localStorage` has no `tribetronSave.player`.
- Help opens a modal and `ok` closes it.
- Clicking the image embeds the YouTube iframe and hides the image. (Needs internet. Mark N/A if offline.)
- Unknown URLs such as `#/nonsense` redirect to `/`.

- [ ] Pass  - [ ] Fail  Notes:

## 2. Campaign battle (`/game`, `/shop`, `/battle`, `/custombattle`)

Steps:
1. Click New Campaign. The player dialog defaults to name `Thunder` and team `Superions`. Click the continue button.
2. The first scenario (`HereItBegins`) is a venture. Complete it per section 6, then click Continue Campaign. The next scenario is `level0`, a plain battle.
3. On `/game` check the player panel (name, team, money, level) and the "Next battle" panel (opponent team, roster, reward, Shop button).
4. Click Shop (see section 9), buy bots until the roster is full, click To Battle.
5. On `/battle`, place bots on the map, click Play, watch the battle to the end. Use the speed buttons.
6. Win: click Continue Campaign. Lose: click Continue to Main Menu.
7. Later in the campaign reach a scenario with `"type": "battle"` (for example `Watchout`, `BehindWall`, `Bombs`, `Combs`, `Hackers`, `Final`). These route to `/custombattle`. Play one, using an ability from the ability bar if available at your level.

Expected:
- Battle runs turn by turn, health bars drop, destroyed bots show the broken marker, the battle log updates.
- Winning adds the reward to money and moves to the next scenario. A level-up dialog appears on scenarios with `levelup` set, and player level and avatar stats increase.
- Losing returns to the main menu and the campaign is reset.
- Opening `/battle` or `/game` directly with no player redirects to `/`.

- [ ] Pass  - [ ] Fail  Notes:

## 3. Rumble (`/rumble`, `RumbleController`)

Steps:
1. From the main menu click New Rumble.
2. Click Show Map Options. Change width, height, bots per team, traps and random walls with the number pickers. Try values outside the limits (width 5 to 15, bots per team 1 to 20).
3. Click New Game, then Play. Pause with the same button, use next turn and full turn if shown, and change speed.
4. Let the rumble finish.

Expected:
- Map renders with the chosen size, two teams, traps and random walls.
- Invalid settings show a red message and do not start a game.
- Rumble ends with a win message naming the winner or a tie, and New Game starts a fresh one.

- [ ] Pass  - [ ] Fail  Notes:

## 4. Custom battle (`/custombattle`, `CustomBattleController`)

Steps:
1. In a campaign, advance to a scenario with `"type": "battle"` (see section 2, step 7). `/game` shows the opponent roster for it.
2. Go to the shop, fill the roster, click To Battle. The route must be `/custombattle`, not `/battle`.
3. Check that the scenario layout (walls, preplaced objects) matches the scenario file in `app/res/`.
4. Play to the end, then Continue Campaign.

Expected:
- Preset map with predefined walls, traps and enemy bots. Player bots are placed by clicking free areas.
- Win and loss behave as in section 2.

- [ ] Pass  - [ ] Fail  Notes:

## 5. Pairs (`/pairs`, `PairsController`)

Steps:
1. Reach a scenario with `"type": "pairs"` (first one is `pairs`, third in the campaign). `/game` shows reward and a Memory Challenge button.
2. Click Memory Challenge. Flip cards, matching pairs.
3. Test Skip once (in another run) and win once.

Expected:
- Cards flip and stay face up when matched, flip back when not.
- Winning adds the reward to money and returns to `/game` with the next scenario. Skip returns to `/game` without a reward.

- [ ] Pass  - [ ] Fail  Notes:

## 6. Venture (`/venture`, `VentureController`)

Steps:
1. Reach a scenario with `"type": "venture"` (the first campaign scenario `HereItBegins` is one). `/game` shows the story text and a Travel button.
2. Click Travel.
3. Move with the arrow keys and with mouse clicks on adjacent areas. Walk into a mine, an enemy, a wall, and money.
4. Reach the exit, then click Continue Campaign. In another run, die and click back to the main menu.

Expected:
- Player moves one area at a time, walls block, enemies move after the player, messages appear for events.
- Reaching the goal completes the scenario and continues the campaign. Death returns to the main menu.

- [ ] Pass  - [ ] Fail  Notes:

## 7. Conquest (`/conquest`, `ConquestController`)

Steps:
1. Reach a scenario with `"type": "conquest"` (`conquest0`, `conquest1`, `conquest2`). `/game` shows a Conquest button.
2. Click Conquest, select pieces and play against the computer.
3. Test Skip once. Complete it once and click Continue.

Expected:
- Board renders and pieces can be selected and moved by the rules of the mode.
- Win adds the reward and returns to `/game`. Skip returns without reward.

- [ ] Pass  - [ ] Fail  Notes:

## 8. Chess (`/chess`, `ChessController`)

Steps:
1. Reach a scenario with `"type": "chess"` (`chess0`, `chess1`). `/game` shows a Chess button.
2. Click Chess. If the computer plays white (`aiOnBlack` false) it moves first.
3. Select a piece, check that legal moves are highlighted, move it, and wait for the computer reply (expect a pause while it searches at depth 3).
4. Play until game over, or use Skip in another run.

Expected:
- Board shows 8x8 pieces using the bot images. Only legal moves can be made. The computer always replies with a legal move.
- Game over shows one of Checkmate, Stalemate, Insufficient material, Threefold repetition or Move limit reached. On a win, Continue adds the reward.

- [ ] Pass  - [ ] Fail  Notes:

## 9. Shop (`/shop`, `ShopController`)

Steps:
1. From `/game` on a battle scenario click Shop.
2. Tick "Show unavailable" and check that bots above the player level are listed but not buyable.
3. Buy an affordable bot. Check money decreases and the bot appears in the roster.
4. Try to buy past the roster limit and an unaffordable bot.
5. Click a roster bot to open the sell or repair dialog. Sell one, repair a damaged one (damage one first in a battle).
6. Check To Battle is disabled until the roster size equals the required size.

Expected:
- Money and roster update immediately and consistently. Over-limit and too-expensive purchases do nothing in the UI (the controller throws, so a console error is expected for these two cases only).
- Sell refunds money, repair costs money and restores health.

- [ ] Pass  - [ ] Fail  Notes:

## 10. Save and load (`GameController.saveGame`, `LoadGame`, `localStorage`)

Steps:
1. In a campaign with a non-default state (spent money, at least two bots, a damaged bot, level above 1, a few scenarios in) click Save Game on `/game`.
2. In dev tools check `localStorage` has `tribetronSave.player` and `tribetronSave.campaign`.
3. Return to the main menu (reload the page). Load Game is now enabled. Click it.
4. Compare name, team, money, level and roster with step 1. Compare the current scenario.
5. Continue the campaign and play the next scenario.
6. Repeat after advancing past a battle to confirm save overwrites the old one.
7. Reload with a fixture from `docs/save-fixture.md` installed in `localStorage` and load it.

Expected:
- All values match, damaged bots keep their current health, and the same scenario is shown (it is not skipped or repeated).
- The level-up dialog does not show again on the loaded scenario.
- Load Game opens `/game?loaded=1`.

- [ ] Pass  - [ ] Fail  Notes:

## Final result

- [ ] All sections pass. Console free of unexpected errors.
- Failures and notes:
