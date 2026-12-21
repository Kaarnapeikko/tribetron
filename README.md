# Tribetron

![alt tag](https://raw.githubusercontent.com/Humakt83/Portal/master/img/Tribetron.png)

Created with Svelte and TypeScript.

Pick a rumble and watch as tribes of bots battle against each other or enlist your own team in campaign mode 
and survive all the challenges.

## Tech stack

Vite, Svelte 5 and TypeScript (strict), as a plain SPA. Tests run on Vitest, linting uses ESLint with typescript-eslint, and styles are compiled from `src/tribetron.sass` with `sass`.

## Commands

- `npm run dev`: start the dev server
- `npm run build`: production build into `dist/`
- `npm run preview`: serve the built `dist/`
- `npm run typecheck`: svelte-check and tsc
- `npm run lint`: ESLint
- `npm test`: Vitest

Static assets (images, level JSON, music) live in `public/`.

## Sound effects

Bots play `public/sfx/move.wav` when they move, if sound effects are switched on (off by default, separate from the music toggle). A robot type can override the clip with `moveSound`, a path relative to `public/`, for example `moveSound: 'sfx/heavy-step.wav'`.

Bots play `public/sfx/attack.wav` when they attack, under the same sound effects toggle. A robot type can override the clip with `attackSound`, for example `attackSound: 'sfx/clang.wav'`.

### Sound events

All effects go through `Sound.play(event, override?)` in `src/lib/sound.svelte.ts` and stay behind the sound effects toggle (off by default).

| Event | Default clip | Robot type override | Hook in `area.svelte.ts` |
| --- | --- | --- | --- |
| `move` | `sfx/move.wav` | `moveSound` | `setMoveListener` |
| `attack` | `sfx/attack.wav` | `attackSound` | `setAttackListener` |
| `destroyed` | `sfx/destroyed.wav` | `destroyedSound` | `setDestroyedListener` / `notifyDestroyed` |
| `heal` | `sfx/heal.wav` | `healSound` | `setHealListener` / `notifyHeal` |
| `stun` | `sfx/stun.wav` | `stunSound` | `setStunListener` / `notifyStun` |
| `shield` | `sfx/shield.wav` | `shieldSound` | `setShieldListener` / `notifyShield` |
| `explosion` | `sfx/explosion.wav` | `explosionSound` | `setExplosionListener` / `notifyExplosion` |
| `shieldBlock` | `sfx/shieldBlock.wav` | `shieldBlockSound` | `setShieldBlockListener` / `notifyShieldBlock` |
| `hack` | `sfx/hack.wav` | `hackSound` | `setHackListener` / `notifyHack` |
| `teleport` | `sfx/teleport.wav` | `teleportSound` | `setTeleportListener` / `notifyTeleport` |
| `trap` | `sfx/trap.wav` | `trapSound` | `setTrapListener` / `notifyTrap` |
| `spawn` | `sfx/spawn.wav` | `spawnSound` | `setSpawnListener` / `notifySpawn` |
| `mine` | `sfx/explosion.wav` | `mineSound` | `setMineListener` / `notifyMine` |

The listeners are wired in `App.svelte`. Game code fires them where the events happen:

- `shield`: the Shield ability (`abilities.ts`). `shieldBlock`: a shield absorbing a hit (`Robot.receiveDamage`).
- `heal`: `Robot.receiveHealing`. `stun`: `Robot.stun`, which covers the Stun ability and stun mines.
- `mine`: a Mine triggering (`Trap.triggerTrap`). `trap`: Trapper laying a trap.
- `hack`: Hacker and Hackram. `teleport`: the Teleport ability. `spawn`: Multiplicator creating a clone.

`destroyed` and `explosion` have listeners but are not fired by game code yet.

### Volume

The sound controls have separate Music and Effects sliders (0 to 1, defaults 0.5 and 0.7). They are saved in `localStorage` under `tribetronSettings.audio` (`src/lib/settings.ts`) and are rewritten after each game save, which clears the rest of the storage.

### Asset sourcing and license

Clips live in `public/sfx/` and must be CC0 or generated. `destroyed`, `heal`, `stun`, `shield`, `explosion`, `shieldBlock`, `hack`, `teleport`, `trap` and `spawn` are synthesized by `scripts/gen-sfx.mjs` (`node scripts/gen-sfx.mjs`, no dependencies, mono 8-bit 11025 Hz WAV, 2 to 9 kB each). They are original output of that script and are dedicated to the public domain under CC0 1.0. `move.wav` and `attack.wav` are the existing clips, unchanged.

## Deployment

`.github/workflows/deploy.yml` builds the app with `npm ci` and `npm run build` on every push to `master` and publishes `dist/` to GitHub Pages. In the repository settings, set Pages > Source to "GitHub Actions" once. `vite.config.ts` uses `base: './'` and routing is hash based, so the build works from any subpath (such as `/tribetron/`) without extra configuration. Bundle sizes are in [docs/release-notes.md](docs/release-notes.md) and the manual test list is [docs/smoke-checklist.md](docs/smoke-checklist.md).

## Architecture decisions

- [ADR 0001: State and reactivity](docs/adr/0001-state-and-reactivity.md)
