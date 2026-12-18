# Save-file compatibility fixture

## Status: synthesized, not captured

The issue asks for a save captured from the current build. That could not be done: the app cannot be built or run where Phase 0 was prepared (no npm registry access, no browser). `spec/fixtures/save-v1.json` was therefore **written by hand** from the source of `SaveGame.save` (`app/js/services/saveload.js`), `Player`, `Team`, `Robot` and `Campaign`. It has not been compared against a real save. Replace it with a real capture as soon as a build is available.

## Format

A save is two strings in `localStorage`:

| Key | Content |
| --- | --- |
| `tribetronSave.player` | `JSON.stringify(player)` with a replacer that drops any object already seen (this removes the circular `robot.team` link, and also any repeated object) |
| `tribetronSave.campaign` | `JSON.stringify(campaign)`: `scenarios` array and `currentScenario` (plus `loaded`, `loadedScenario` if set at save time) |

`LoadGame.load` only reads `name`, `money`, `level`, `team.name` and, for each of `team.robots`, `typeName` and `currentHealth` from the player, and `scenarios` and `currentScenario` from the campaign. Everything else in the string is ignored, but a real capture keeps the full shape so the fixture also catches format changes.

## Files

- `spec/fixtures/save-v1.json`: object with a `_comment` and the two keys above. The values are the JSON strings to place in `localStorage`.
- `spec/savefixturespec.js`: inlines the same two strings (karma only serves files listed in `karma.conf.js`) and checks that `LoadGame.load` restores them. Keep the inline copy identical to the JSON file.

The fixture describes: player `Fixture`, team `Fixtures`, 57 money, level 4, roster hunter (health 10), medic (health 3), totter (health 5), campaign at scenario `conquest0` (index 6 of 42).

## Capturing a real save

1. Check out the commit you want to pin (for example the last AngularJS build) and run the app.
2. Play a campaign to a non-trivial state: more than one bot, a damaged bot, level above 1, past a few scenarios.
3. Click Save Game on the campaign screen.
4. In the browser dev tools console run:
   ```
   JSON.stringify({
     'tribetronSave.player': localStorage['tribetronSave.player'],
     'tribetronSave.campaign': localStorage['tribetronSave.campaign']
   }, null, 1)
   ```
5. Save the output to `spec/fixtures/save-v1.json` (drop the `_comment` or reword it as "captured from commit X on date Y").
6. Copy the two string values into `FIXTURE` in `spec/savefixturespec.js`, and update the expected values in that spec to match the captured save.
7. Remove the "synthesized" wording from this document and from the spec header.

To try a fixture manually, paste the two values into `localStorage` for the app origin and reload. Load Game on the main menu should become enabled.
