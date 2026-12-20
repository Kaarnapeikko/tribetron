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

Bots play `public/sfx/attack.wav` when they are attacked, under the same sound effects toggle. A robot type can override the clip with `attackSound`, for example `attackSound: 'sfx/clang.wav'`.

## Deployment

`.github/workflows/deploy.yml` builds the app with `npm ci` and `npm run build` on every push to `master` and publishes `dist/` to GitHub Pages. In the repository settings, set Pages > Source to "GitHub Actions" once. `vite.config.ts` uses `base: './'` and routing is hash based, so the build works from any subpath (such as `/tribetron/`) without extra configuration. Bundle sizes are in [docs/release-notes.md](docs/release-notes.md) and the manual test list is [docs/smoke-checklist.md](docs/smoke-checklist.md).

## Architecture decisions

- [ADR 0001: State and reactivity](docs/adr/0001-state-and-reactivity.md)
