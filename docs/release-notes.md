# Release notes: Svelte rewrite (phase 6)

## Bundle size

Measured with `npm run build` (Vite 8, `base: './'`) after the legacy code and font-awesome were removed and the a11y and mobile changes were added.

| Asset | Size | Gzip |
| --- | --- | --- |
| `assets/index-*.js` | 320.17 kB | 102.07 kB |
| `assets/index-*.css` | 152.06 kB | 24.99 kB |
| `assets/glyphicons-halflings-regular-*` (woff2, woff, ttf, eot, svg) | 18 to 109 kB each | svg 27 kB |

Start of phase 6 (before this change): JS 318.68 kB (101.60 gz), CSS 151.54 kB (24.84 gz).

The main chunk is below the 500 kB threshold set for this phase, so no code splitting was added. The audio element is only created when the sound toggle first plays (`src/lib/sound.svelte.ts`), so `Tribetron.mp3` is not fetched at load.

## Static assets in `public/`

| Asset | Size | Note |
| --- | --- | --- |
| `Tribetron.mp3` | 1.7 MB | Loaded on demand, not compressed further |
| `img/` (96 PNG files) | 4.0 MB | `bots.png` sprite sheet is 775 kB, the rest are under 110 kB. Not recompressed. |

These were left as they are. Recompressing the PNGs (for example with oxipng or conversion to WebP) is a possible follow-up.

## Other changes

- Angular, jQuery, gulp, bower, font-awesome and the legacy `app/`, `spec/` code are removed.
- `ModalFrame` is now a modal dialog (`role="dialog"`, `aria-modal`, accessible name, focus moved in and restored, Tab kept inside, Escape closes through each screen's close action).
- Touch screens: `infoClick` also fires on a 500 ms long press, replacing the right click for bot info.
- Narrow screens (up to 767 px): columns stack, fixed widths shrink to the viewport, boards scroll sideways, buttons are at least 44 px high. This was written from the CSS and has not been looked at in a real browser (see the smoke checklist).
- Deploy: `.github/workflows/deploy.yml` publishes to GitHub Pages. Assets use relative URLs (`base: './'`).
